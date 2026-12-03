import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import * as calendarRepo from "@kan/db/repository/calendar.repo";
import {
  boards,
  cardToWorkspaceMembers,
  cards,
  lists,
  workspaceMembers,
} from "@kan/db/schema";

import { createTestDb, seedTestData } from "./test-db";

describe("calendar repo", () => {
  it("returns only active, assigned cards with due dates", async () => {
    const db = await createTestDb();
    const { user, workspace } = await seedTestData(db);

    const [member] = await db
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.userId, user.id),
          eq(workspaceMembers.workspaceId, workspace.id),
        ),
      )
      .limit(1);

    const [board] = await db
      .insert(boards)
      .values({
        publicId: "calboard1234",
        name: "Calendar board",
        slug: "calendar-board",
        createdBy: user.id,
        workspaceId: workspace.id,
      })
      .returning();

    const [list] = await db
      .insert(lists)
      .values({
        publicId: "callist12345",
        name: "Calendar list",
        index: 0,
        createdBy: user.id,
        boardId: board!.id,
      })
      .returning();

    const dueDate = new Date("2026-12-03T12:00:00.000Z");

    const [assignedDated, assignedUndated, unassignedDated] = await db
      .insert(cards)
      .values([
        {
          publicId: "calcard12345",
          title: "Assigned and dated",
          index: 0,
          createdBy: user.id,
          listId: list!.id,
          dueDate,
        },
        {
          publicId: "calcard12346",
          title: "Assigned but undated",
          index: 1,
          createdBy: user.id,
          listId: list!.id,
        },
        {
          publicId: "calcard12347",
          title: "Dated but unassigned",
          index: 2,
          createdBy: user.id,
          listId: list!.id,
          dueDate,
        },
      ])
      .returning();

    await db.insert(cardToWorkspaceMembers).values([
      { cardId: assignedDated!.id, workspaceMemberId: member!.id },
      { cardId: assignedUndated!.id, workspaceMemberId: member!.id },
    ]);

    const rows = await calendarRepo.getAssignedCardsWithDueDate(db, user.id);

    expect(rows).toEqual([
      {
        publicId: assignedDated!.publicId,
        title: assignedDated!.title,
        description: null,
        dueDate,
        listName: "Calendar list",
        boardName: "Calendar board",
        workspaceName: "Test Workspace",
      },
    ]);
    expect(rows.some((row) => row.publicId === unassignedDated!.publicId)).toBe(
      false,
    );
  });
});
