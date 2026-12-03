import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";

import type { dbClient } from "@kan/db/client";
import {
  boards,
  cardToWorkspaceMembers,
  cards,
  lists,
  workspaceMembers,
  workspaces,
} from "@kan/db/schema";

/**
 * Cards assigned to a user that have a due date, across every workspace the
 * user is an active member of. Archived boards, template boards and deleted
 * entities are excluded.
 */
export const getAssignedCardsWithDueDate = async (
  db: dbClient,
  userId: string,
) => {
  return db
    .select({
      publicId: cards.publicId,
      title: cards.title,
      description: cards.description,
      dueDate: cards.dueDate,
      listName: lists.name,
      boardName: boards.name,
      workspaceName: workspaces.name,
    })
    .from(cardToWorkspaceMembers)
    .innerJoin(
      workspaceMembers,
      eq(cardToWorkspaceMembers.workspaceMemberId, workspaceMembers.id),
    )
    .innerJoin(cards, eq(cardToWorkspaceMembers.cardId, cards.id))
    .innerJoin(lists, eq(cards.listId, lists.id))
    .innerJoin(boards, eq(lists.boardId, boards.id))
    .innerJoin(workspaces, eq(boards.workspaceId, workspaces.id))
    .where(
      and(
        eq(workspaceMembers.userId, userId),
        isNull(workspaceMembers.deletedAt),
        eq(workspaceMembers.status, "active"),
        isNull(cards.deletedAt),
        isNotNull(cards.dueDate),
        isNull(lists.deletedAt),
        isNull(boards.deletedAt),
        eq(boards.isArchived, false),
        eq(boards.type, "regular"),
        isNull(workspaces.deletedAt),
      ),
    )
    .orderBy(asc(cards.dueDate), asc(cards.publicId));
};
