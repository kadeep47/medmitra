import { Reminder } from '../../types';

// History is generated relative to "today" by the repository at seed time
// (see data/ram_prasad/adherence.ts) so demo charts never go stale.
export const MEDICATIONS: Omit<Reminder, 'history'>[] = [
  {
    id: 'r1', name: 'BP Tablet (Amlodipine)', time: '09:00', frequency: 'Daily', type: 'medicine',
    assignedFamilyMemberId: 'f2', instructions: 'After breakfast'
  },
  {
    id: 'r2', name: 'Evening Walk', time: '17:30', frequency: 'Daily', type: 'lifestyle',
    assignedFamilyMemberId: 'f1', instructions: '20 mins in park'
  },
  {
    id: 'r3', name: 'Diabetes Pill (Metformin)', time: '20:00', frequency: 'Daily', type: 'medicine',
    assignedFamilyMemberId: 'f3', instructions: 'With dinner'
  },
  {
    id: 'r4', name: 'Water Intake', time: '11:00', frequency: 'Daily', type: 'lifestyle',
    assignedFamilyMemberId: 'f1'
  }
];
