import { BadRequestException, Injectable } from "@nestjs/common";

import * as calendarRepo from "@kan/db/repository/calendar.repo";
import { stripHtml } from "@kan/shared/utils";

import { db } from "../../common/session.util.js";
import {
  buildCalendarFeed,
  formatDateInTimeZone,
  isValidTimeZone,
} from "./calendar.ics.js";

const DEFAULT_TIME_ZONE = "Europe/Copenhagen";
const MAX_DESCRIPTION_LENGTH = 4000;

@Injectable()
export class CalendarService {
  async getFeed(input: {
    userId: string;
    userName: string;
    timeZone?: string;
  }) {
    const timeZone = input.timeZone ?? DEFAULT_TIME_ZONE;

    if (!isValidTimeZone(timeZone)) {
      throw new BadRequestException(`Unknown timezone: ${timeZone}`);
    }

    const cards = await calendarRepo.getAssignedCardsWithDueDate(
      db,
      input.userId,
    );
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, "");

    const events = cards.flatMap((card) => {
      if (!card.dueDate) return [];

      const description = [
        `Assigned to: ${input.userName}`,
        `Workspace: ${card.workspaceName}`,
        `Board: ${card.boardName}`,
        `List: ${card.listName}`,
        ...(card.description
          ? [
              "",
              stripHtml(card.description).slice(0, MAX_DESCRIPTION_LENGTH),
            ]
          : []),
      ].join("\n");

      return [
        {
          uid: `card-${card.publicId}@kan`,
          title: card.title,
          description,
          date: formatDateInTimeZone(card.dueDate, timeZone),
          url: baseUrl ? `${baseUrl}/cards/${card.publicId}` : undefined,
        },
      ];
    });

    return buildCalendarFeed({
      calendarName: `${input.userName}'s Kan tasks`,
      timeZone,
      events,
    });
  }
}
