import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { DoseState } from '../lib/reminders';
import { RelationFolder, Reminder } from '../types';
import { ChatDetailView } from './ChatDetailView';
import { ChatsView } from './ChatsView';
import { MedsView } from './MedsView';
import { ReminderAlert } from './ReminderAlert';

const folder = (name: string, relationship: string): RelationFolder => ({
  info: { id: 'x', name, age: '10', relationship, backwardRelationship: 'x', personality: 'Kind', photo: '' },
  chat: [{ id: 'm', senderId: 'x', type: 'text', content: 'Hello', timestamp: 0, isRead: true }],
  lastMessageTime: 0, unreadCount: 0
});
const med: Reminder = { id: 'r1', name: 'BP tablet', time: '09:00', frequency: 'Daily', type: 'medicine', history: [] };
const noop = vi.fn();
const chat = (f: RelationFolder) => renderToStaticMarkup(
  <ChatDetailView folder={f} onBack={noop} onSendMessage={noop} />);

describe('chat screens', () => {
  it('says the replies come from an AI and not from the person', () => {
    const html = chat(folder('Aarav', 'Grandson'));
    expect(html).toContain('written by AI, not by Aarav');
    expect(html).toContain('Written by AI');
    expect(html).toContain('Send message');
  });

  it('does not let anyone chat with an imitation doctor', () => {
    const html = chat(folder('Dr. Sharma', 'Family Doctor'));
    expect(html).toContain('does not imitate doctors');
    expect(html).not.toContain('Send message');
    expect(html).not.toContain('in the style of');
  });

  it('labels the chat list', () => {
    expect(renderToStaticMarkup(<ChatsView relations={[folder('Aarav', 'Grandson')]} onOpenChat={noop} onGoToFamily={noop} />)).toContain('>AI<');
  });
});

describe('reminder screens', () => {
  const meds = (r: Reminder, state: DoseState) => renderToStaticMarkup(
    <MedsView medications={[r]} doses={{ r1: { state, date: '2026-12-28', start: 0 } }} alerts="off" onEnableAlerts={noop} onAddToCalendar={noop}
      onMedAction={noop} onMedUndo={noop} onAddSchedule={async () => true} onAddManually={noop} onRemove={noop} />);

  it('shows what is due with clear choices', () => {
    const html = renderToStaticMarkup(<ReminderAlert due={[{ ...med, doseDate: '2026-12-28' }]} onAction={noop} onSnooze={noop} />);
    expect(html).toContain('BP tablet');
    expect(html).toContain('role="alert"');
    for (const label of ['Taken', 'Skip', '10 minutes']) expect(html).toContain(label);
    expect(renderToStaticMarkup(<ReminderAlert due={[]} onAction={noop} onSnooze={noop} />)).toBe('');
  });

  it('never tells someone to just take a late medicine', () => {
    expect(meds(med, 'late')).toContain('ask your doctor or pharmacist');
  });

  it('says when a reminder has no alarm, and that alerts need the app open', () => {
    const html = meds({ ...med, frequency: 'Weekly' }, 'none');
    expect(html).toContain('No alarm');
    expect(html).toContain('while MediMitra is open');
    expect(html).toContain('Medicine names and instructions will be visible');
  });
});
