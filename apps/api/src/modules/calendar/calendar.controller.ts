import type { Request } from "express";
import {
  Controller,
  Get,
  Header,
  Query,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import {
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from "@nestjs/swagger";

import {
  headersFromRaw,
  resolveUserFromHeaders,
} from "../../common/session.util.js";
import { CalendarService } from "./calendar.service.js";
import { CalendarQueryDto } from "./dto/calendar.dto.js";

@ApiTags("Calendar")
@Controller()
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get("calendar.ics")
  @ApiOperation({
    operationId: "getCalendarFeed",
    summary: "Get an iCalendar feed of your assigned cards with due dates",
    description:
      "Returns an all-day iCalendar feed for every card assigned to the authenticated user that has a due date, across all workspaces. Authenticate with an API key in the `token` query parameter.",
  })
  @ApiProduces("text/calendar")
  @ApiOkResponse({
    description: "An iCalendar (RFC 5545) feed.",
    content: { "text/calendar": { schema: { type: "string" } } },
  })
  @Header("Content-Type", "text/calendar; charset=utf-8")
  @Header("Content-Disposition", 'inline; filename="kan.ics"')
  @Header("Cache-Control", "private, max-age=300")
  async getFeed(
    @Req() req: Request,
    @Query() query: CalendarQueryDto,
  ): Promise<string> {
    const headers = headersFromRaw(req.headers);
    if (query.token) headers.set("authorization", `Bearer ${query.token}`);

    const { user } = await resolveUserFromHeaders(headers);
    if (!user) throw new UnauthorizedException("A valid API key is required");

    return this.calendarService.getFeed({
      userId: user.id,
      userName: user.name,
      timeZone: query.tz,
    });
  }
}
