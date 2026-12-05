import { describe, expect, it } from "vitest";
import { canManageRoles, canUseLibraryCounter, hasRole, isStudentId, portalId, portalIdLabel, studyLine, type AppRole } from "@/lib/account";
import { legacyKey, readUserItem, userKey, writeUserItem, type StorageLike } from "@/lib/user-storage";

describe("roles", () => {
  it("checks every role a person holds, not only the first", () => {
    const both: AppRole[] = ["student", "library_staff"];
    expect(hasRole(both, "student")).toBe(true);
    expect(hasRole(both, "library_staff")).toBe(true);
    expect(hasRole(both, "admin")).toBe(false);
    expect(canUseLibraryCounter(both)).toBe(true);
    expect(canUseLibraryCounter(["library_staff", "student"])).toBe(true);
  });
  it("opens the library counter to library staff and admins, never to finance staff or students", () => {
    expect(canUseLibraryCounter(["library_staff"])).toBe(true);
    expect(canUseLibraryCounter(["admin"])).toBe(true);
    expect(canUseLibraryCounter(["finance_staff"])).toBe(false);
    expect(canUseLibraryCounter(["student", "finance_staff"])).toBe(false);
    expect(canUseLibraryCounter(["student"])).toBe(false);
    expect(canUseLibraryCounter([])).toBe(false);
  });
  it("lets only admins assign roles", () => {
    expect(canManageRoles(["admin"])).toBe(true);
    expect(canManageRoles(["library_staff", "finance_staff", "student"])).toBe(false);
  });
});

describe("Student IDs and the profile line", () => {
  it("accepts 2-digit intake year + 3-letter faculty code + 5 digits", () => {
    expect(isStudentId("24UEB01176")).toBe(true);
    expect(isStudentId("26UEB00001")).toBe(true);
    for (const bad of ["KS000001", "24ueb01176", "2401176", "24UEB0117", "24UE001176", "124UEB01176"]) expect(isStudentId(bad)).toBe(false);
  });
  it("shows a Student ID, or a Staff ID for staff without one", () => {
    expect(portalId({ studentId: "24UEB01176", staffId: null })).toBe("24UEB01176");
    expect(portalIdLabel({ studentId: "24UEB01176" })).toBe("Student ID");
    expect(portalId({ studentId: null, staffId: "STF00001" })).toBe("STF00001");
    expect(portalIdLabel({ studentId: null })).toBe("Staff ID");
    expect(studyLine({ programme: "BSc Computer Science", yearOfStudy: 2, roles: ["student"] })).toBe("BSc Computer Science, year 2");
    expect(studyLine({ programme: null, yearOfStudy: null, roles: ["library_staff"] })).toBe("Library staff");
  });
});

function memoryStorage(): StorageLike & { keys: () => string[] } {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
    keys: () => [...data.keys()],
  };
}

describe("browser data saved per account", () => {
  it("stores under kestrel:<userId>:<name> and never shows one account another's data", () => {
    const storage = memoryStorage();
    writeUserItem(storage, "user-a", "clubs-v1", "A's clubs");
    expect(storage.keys()).toEqual(["kestrel:user-a:clubs-v1"]);
    expect(userKey("user-a", "clubs-v1")).toBe("kestrel:user-a:clubs-v1");
    expect(readUserItem(storage, "user-a", "clubs-v1", false)).toBe("A's clubs");
    expect(readUserItem(storage, "user-b", "clubs-v1", false)).toBeNull();
    expect(readUserItem(storage, "user-b", "clubs-v1", true)).toBeNull();
  });
  it("moves data saved before accounts existed to the legacy owner only", () => {
    const storage = memoryStorage();
    storage.setItem(legacyKey("study-bookings"), "old bookings");
    expect(legacyKey("study-bookings")).toBe("kestrel-study-bookings");
    // Another account signs in first: fresh start, and the old data is left untouched.
    expect(readUserItem(storage, "user-b", "study-bookings", false)).toBeNull();
    expect(storage.getItem("kestrel-study-bookings")).toBe("old bookings");
    // The legacy owner signs in: the data moves into their account.
    expect(readUserItem(storage, "user-chew", "study-bookings", true)).toBe("old bookings");
    expect(storage.getItem("kestrel-study-bookings")).toBeNull();
    expect(storage.getItem("kestrel:user-chew:study-bookings")).toBe("old bookings");
    expect(readUserItem(storage, "user-b", "study-bookings", false)).toBeNull();
  });
  it("keeps the legacy owner's newer saved data over old leftovers", () => {
    const storage = memoryStorage();
    writeUserItem(storage, "user-chew", "favs", "new");
    storage.setItem(legacyKey("favs"), "old");
    expect(readUserItem(storage, "user-chew", "favs", true)).toBe("new");
  });
});
