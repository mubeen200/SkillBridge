import type { SessionItem, WorkshopItem } from '../types/api';

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

/**
 * Generates and downloads an RFC 5545 .ics calendar invite compatible with
 * Apple Calendar (iOS/macOS), Google Calendar, and Outlook.
 */
export function downloadSessionIcs(session: SessionItem): void {
  const start = new Date(session.scheduledAt);
  const end = new Date(start.getTime() + (session.durationMins || 45) * 60 * 1000);
  const summary = session.isSwap
    ? `SkillBridge Swap: ${session.skillTitle}`
    : `SkillBridge Session: ${session.skillTitle}`;

  const descParts = [
    `Mentor: ${session.mentorName}`,
    `Learner: ${session.learnerName}`,
    session.offeredSwapTitle ? `Offered Swap: ${session.offeredSwapTitle}` : '',
    session.accessibilitySummary ? `Accessibility: ${session.accessibilitySummary}` : '',
    session.meetingLink ? `Meeting Link: ${session.meetingLink}` : '',
    session.note ? `Notes: ${session.note}` : '',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SkillBridge//Community Skill-Sharing//EN',
    'BEGIN:VEVENT',
    `UID:skillbridge-${session.id}@skillbridge.app`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    session.meetingLink ? `LOCATION:${escapeIcsText(session.meetingLink)}` : 'LOCATION:Online / SkillBridge',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `skillbridge-${session.skillTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadWorkshopIcs(circle: WorkshopItem): void {
  const start = new Date(circle.scheduledAt);
  const end = new Date(start.getTime() + (circle.durationMins || 45) * 60 * 1000);
  const descParts = [
    `Community Circle hosted by ${circle.hostName}`,
    circle.description,
    circle.accessibilityTags?.length ? `Accessibility: ${circle.accessibilityTags.join(', ')}` : '',
    circle.meetingLink ? `Meeting Link: ${circle.meetingLink}` : '',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SkillBridge//Community Skill-Sharing//EN',
    'BEGIN:VEVENT',
    `UID:skillbridge-circle-${circle.id}@skillbridge.app`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(`SkillBridge Circle: ${circle.title}`)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    circle.meetingLink ? `LOCATION:${escapeIcsText(circle.meetingLink)}` : 'LOCATION:Online / SkillBridge',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `skillbridge-circle-${circle.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
