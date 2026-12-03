import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const CalendarQuerySchema = z.object({
  token: z
    .string()
    .min(1)
    .optional()
    .describe(
      "Kan API key used to authenticate the calendar subscription. Calendar clients cannot send cookies, so pass an API key here.",
    ),
  tz: z
    .string()
    .min(1)
    .optional()
    .describe(
      "IANA timezone used to map due dates to calendar days. Defaults to Europe/Copenhagen.",
    ),
});

export class CalendarQueryDto extends createZodDto(CalendarQuerySchema) {}
