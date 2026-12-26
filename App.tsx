import React, { useMemo, useRef, useState } from 'react';
import { BarChart2, Loader2, MessageCircle, Pill, User, Users } from 'lucide-react';

import { Message, RelationFolder, Reminder, UserData } from './types';

import { clearUserApiKey, generatePersonaChatReply, getUserApiKey, hasApiKey, parseSchedule, setUserApiKey } from './services/geminiService';
import { toLocalDateString } from './data/ram_prasad/adherence';
import { buildCalendar } from './lib/calendar';
import { todaySummary } from './lib/familyMessage';
import { aiUnavailableText, isClinician } from './lib/persona';
import { recordAction, toReminders, undoAction } from './lib/reminders';
import { clearReminderAlerts, useReminders } from './lib/useReminders';

import { alertStatus, enableAlerts } from './services/alerts';
import { nanuRepo } from './services/repository';
import { escapeCsvField } from './lib/utils';

import { LoadingOverlay } from './components/LoadingOverlay';
import { Modal } from './components/Modal';
import { PersonDetails, PersonForm } from './components/PersonForm';
import { RealMessage } from './components/RealMessage';
import { NewReminder, ReminderForm } from './components/ReminderForm';
import { ChatsView } from './components/ChatsView';
import { ChatDetailView } from './components/ChatDetailView';
import { FamilyView } from './components/FamilyView';
import { MedsView } from './components/MedsView';
import { ReminderAlert } from './components/ReminderAlert';
import { StatsView } from './components/StatsView';
import { ProfileView } from './components/ProfileView';

type Tab = 'chats' | 'family' | 'meds' | 'stats' | 'profile';

type Dialog =
  | { kind: 'add-member' }
  | { kind: 'edit-member'; id: string }
  | { kind: 'real-message'; id: string }
  | { kind: 'add-reminder' }
  | { kind: 'emergency' };

/** What an open window was filled in from. If this changes in another tab, saving would undo that change. */
const dialogSource = (dialog: Dialog | null, data: UserData | null): string => {
  if (!dialog || !data) return '';
  if (dialog.kind === 'emergency') {
    const m = data.profile.medical;
    return JSON.stringify([m.emergencyContactName, m.emergencyContactRelation, m.emergencyContactPhone]);
  }
  if (dialog.kind === 'edit-member') return JSON.stringify(data.relations[dialog.id]?.info ?? null);
  if (dialog.kind === 'real-message') return JSON.stringify([data.relations[dialog.id]?.info.name, data.relations[dialog.id]?.info.phone]);
  return '';
};

export default function App() {
  // --- State ---
  const [activeTab, setActiveTab] = useState<Tab>('chats');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);

  const [data, setData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');

  // The open window, if any
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [notice, setNotice] = useState('');
  const latest = useRef({ dialog, data });
  latest.current = { dialog, data };
  /** Data read from storage. It is never written back, or it could undo a newer change by another tab. */
  const fromStorage = useRef<UserData | null>(null);

  // Fatal load error (e.g. localStorage blocked) — shown with a manual reset option
  const [loadError, setLoadError] = useState<string | null>(null);

  // Profile API key management
  const [userApiKey, setUserApiKeyState] = useState<string>(() => getUserApiKey());

  // Reminder alerts
  const [alerts, setAlerts] = useState(alertStatus);
  const { now, due, doses, snooze } = useReminders(data?.medications);

  // --- Initialization ---

  React.useEffect(() => {
    // Initial Load via Repository
    try {
      const d = nanuRepo.load();
      fromStorage.current = d;
      setData(d);
    } catch (e) {
      console.error("Failed to load data:", e);
      setLoadError(
        e instanceof Error && e.name === 'StorageUnavailableError'
          ? 'Your browser is blocking local storage (private mode?). MediMitra needs it to save your data.'
          : 'Something went wrong while loading your data.'
      );
    }
  }, []);

  // Persistence Hook
  React.useEffect(() => {
    if (data && data !== fromStorage.current) {
      nanuRepo.save(data);
    }
  }, [data]);

  // Another tab changed the data. Without this, saving here would undo it.
  React.useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== nanuRepo.storageKey() || !e.newValue) return;
      const next = nanuRepo.load();
      const open = latest.current;
      if (dialogSource(open.dialog, open.data) !== dialogSource(open.dialog, next)) {
        setDialog(null);
        setNotice('This person was changed in another tab, so the window was closed. Please check the details and open it again.');
      }
      fromStorage.current = next;
      setData(next);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const reloadDemo = () => {
    if (window.confirm("This deletes everything you added and brings the demo back. Continue?")) {
      setIsLoading(true);
      setLoadingText("Restoring the demo...");
      nanuRepo.reset();
      clearReminderAlerts();
      window.location.reload();
    }
  };

  // --- Derived State ---
  const relationsList = useMemo<RelationFolder[]>(
    () => (data?.relations ? Object.values(data.relations) : []),
    [data]
  );

  // Safety check: if data isn't loaded yet
  if (loadError) return (
    <div className="h-screen flex items-center justify-center bg-slate-50 flex-col text-center p-6">
      <p className="text-red-700 font-bold text-lg mb-2">Could not load MediMitra</p>
      <p className="text-slate-600 mb-6 max-w-xs">{loadError}</p>
      <button
        onClick={() => { nanuRepo.reset(); clearReminderAlerts(); window.location.reload(); }}
        className="bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-800"
      >
        Reset data and restart
      </button>
    </div>
  );

  if (!data) return (
    <div className="h-screen flex items-center justify-center bg-slate-50 flex-col">
      <Loader2 className="animate-spin text-emerald-700 w-10 h-10 mb-4"/>
      <p className="text-slate-600 font-medium">Loading MediMitra...</p>
    </div>
  );

  const { profile, medications, relations } = data;
  const selectedFolder = selectedChatId ? relations[selectedChatId] : null;

  // --- Actions ---

  const handleOpenChat = (relationId: string) => {
    if (!relationId || !relations[relationId]) {
      console.error("Invalid relationId:", relationId);
      return;
    }
    setSelectedChatId(relationId);
    setActiveTab('chats');
    // Clear unread
    setData(prev => {
        if (!prev || !prev.relations[relationId]) return prev;
        return {
            ...prev,
            relations: {
                ...prev.relations,
                [relationId]: {
                    ...prev.relations[relationId],
                    unreadCount: 0
                }
            }
        };
    });
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedChatId || !text.trim()) return;
    const relation = relations[selectedChatId];
    if (!relation) {
      console.error("Relation not found for chatId:", selectedChatId);
      return;
    }
    
    // 1. Add User Message
    const newMsg: Message = {
        id: Date.now().toString(),
        senderId: 'user',
        type: 'text',
        content: text,
        timestamp: Date.now(),
        isRead: true
    };

    setData(prev => {
        if (!prev || !prev.relations[selectedChatId]) {
          console.error("Cannot add message: relation not found", selectedChatId);
          return prev;
        }
        return {
            ...prev,
            relations: {
                ...prev.relations,
                [selectedChatId]: {
                    ...prev.relations[selectedChatId],
                    chat: [...prev.relations[selectedChatId].chat, newMsg],
                    lastMessageTime: Date.now()
                }
            }
        }
    });

    // 2. AI Reply
    try {
        // Construct History for Gemini (last 10 messages, including the new one we just added)
        const chatWithNewMessage = [...relation.chat, newMsg];
        const historyForAi = chatWithNewMessage.slice(-10).map(m => ({
            role: m.senderId === 'user' ? 'user' : 'model',
            parts: [{ text: m.content }]
        }));

        const replyText = await generatePersonaChatReply(
            text,
            historyForAi,
            relation.info.name,
            relation.info.relationship,
            relation.info.personality
        );
        
        const replyMsg: Message = {
            id: (Date.now() + 1).toString(),
            senderId: relation.info.id,
            type: 'text',
            content: replyText,
            timestamp: Date.now(),
            // The user is viewing this chat right now, so the reply is read immediately.
            isRead: true
        };

        setData(prev => {
            if (!prev || !prev.relations[selectedChatId]) {
              console.error("Cannot add reply: relation not found", selectedChatId);
              return prev;
            }
            return {
                ...prev,
                relations: {
                    ...prev.relations,
                    [selectedChatId]: {
                        ...prev.relations[selectedChatId],
                        chat: [...prev.relations[selectedChatId].chat, replyMsg],
                        lastMessageTime: Date.now()
                    }
                }
            }
        });

    } catch (e) {
        console.error("AI Reply Failed", e);
        // Add a fallback message to show the user something went wrong
        const errorMsg: Message = {
            id: (Date.now() + 2).toString(),
            senderId: 'system',
            type: 'text',
            content: aiUnavailableText(relation.info.name, hasApiKey()),
            timestamp: Date.now(),
            isRead: false
        };
        setData(prev => {
            if (!prev || !prev.relations[selectedChatId]) return prev;
            return {
                ...prev,
                relations: {
                    ...prev.relations,
                    [selectedChatId]: {
                        ...prev.relations[selectedChatId],
                        chat: [...prev.relations[selectedChatId].chat, errorMsg],
                        lastMessageTime: Date.now()
                    }
                }
            };
        });
    }
  };

  const handleMedAction = (id: string, action: 'taken' | 'skipped', doseDate: string) => {
      setData(prev => prev && {
          ...prev,
          medications: prev.medications.map(m => m.id === id ? recordAction(m, action, doseDate) : m)
      });
  };

  const handleMedUndo = (id: string, doseDate: string) => {
      setData(prev => prev && {
          ...prev,
          medications: prev.medications.map(m => m.id === id ? undoAction(m, doseDate) : m)
      });
  };

  const handleAddMember = (p: PersonDetails) => {
    const id = `f_${Date.now()}`;
    const member: RelationFolder = {
      info: { id, name: p.name, age: p.age.trim(), relationship: p.relationship, backwardRelationship: 'Relative', personality: p.personality.trim() || 'Caring', photo: '', phone: p.phone || undefined },
      chat: [],
      lastMessageTime: Date.now(),
      unreadCount: 0
    };
    setData(prev => prev && { ...prev, relations: { ...prev.relations, [id]: member } });
    setDialog(null);
  };

  const handleEditMember = (id: string, p: PersonDetails) => {
    setData(prev => {
      const folder = prev?.relations[id];
      if (!prev || !folder) return prev;
      const info = { ...folder.info, name: p.name, relationship: p.relationship, age: p.age.trim(), personality: p.personality.trim() || 'Caring', phone: p.phone || undefined };
      return { ...prev, relations: { ...prev.relations, [id]: { ...folder, info } } };
    });
    setDialog(null);
  };

  const handleDeleteMember = (id: string) => {
    if (!window.confirm("Remove this person and their chat?")) return;
    setData(prev => {
        if(!prev) return null;
        const newRels = { ...prev.relations };
        delete newRels[id];
        return { ...prev, relations: newRels };
    });
    setDialog(null);
  };

  const handleSaveEmergency = (p: PersonDetails) => {
    setData(prev => prev && {
      ...prev,
      profile: { ...prev.profile, medical: { ...prev.profile.medical, emergencyContactName: p.name, emergencyContactRelation: p.relationship, emergencyContactPhone: p.phone } }
    });
    setDialog(null);
  };

  const handleAddReminder = (r: NewReminder) => {
    const createdAt = Date.now();
    setData(prev => prev && { ...prev, medications: [...prev.medications, { ...r, id: `r_${createdAt}`, history: [], createdAt }] });
    setDialog(null);
  };

  const handleRemoveReminder = (r: Reminder) => {
    if (!window.confirm(`Remove "${r.name}" and its history? This cannot be undone. If it is in your calendar, remove it there too.`)) return;
    setData(prev => prev && { ...prev, medications: prev.medications.filter(m => m.id !== r.id) });
  };

  const handleSaveApiKey = (key: string) => {
    const trimmed = key.trim();
    if (!trimmed) return;
    setUserApiKey(trimmed);
    setUserApiKeyState(trimmed);
  };

  const handleClearApiKey = () => {
    clearUserApiKey();
    setUserApiKeyState('');
  };

  /**
   * Parses free-text input (e.g. "Iron pill daily at 10am") into reminders
   * via the Gemini schedule parser and appends them to the user's schedule.
   */
  const handleAddSchedule = async (input: string): Promise<boolean> => {
    const parsed = await parseSchedule(input); // alerts + returns [] on failure
    if (!Array.isArray(parsed) || parsed.length === 0) return false;

    const { reminders, rejected } = toReminders(parsed, new Date());
    if (rejected.length > 0) {
      alert(`Please add a clear time for: ${rejected.join(', ')}. For example "Iron pill daily at 10am".`);
    }
    if (reminders.length === 0) return false;
    setData(prev => prev && { ...prev, medications: [...prev.medications, ...reminders] });
    return true;
  };

  const downloadFile = (content: string, type: string, filename: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleAddToCalendar = () => {
    const { text, count } = buildCalendar(medications, new Date());
    if (count === 0) {
      alert('There are no daily or named-day reminders to add yet.');
      return;
    }
    downloadFile(text, 'text/calendar;charset=utf-8;', 'medimitra_reminders.ics');
  };

  const generateCSV = () => {
    // RFC-4180-safe rows; Blob download avoids data-URI escaping issues.
    const rows: string[] = ['Date,Medicine,Status'];
    medications.forEach(med => {
      med.history.forEach(h => {
        rows.push(`${h.date},${escapeCsvField(med.name)},${h.status}`);
      });
    });
    downloadFile(rows.join('\n'), 'text/csv;charset=utf-8;', 'medimitra_history.csv');
  };

  return (
    <div className="h-screen flex flex-col bg-slate-50 max-w-md mx-auto shadow-2xl overflow-hidden relative">
      {isLoading && <LoadingOverlay text={loadingText} />}
      
      <ReminderAlert due={due} onAction={handleMedAction} onSnooze={snooze} />
      {notice && (
        <div role="status" className="bg-slate-800 text-white p-4 flex items-center gap-3 shrink-0">
          <p className="flex-1">{notice}</p>
          <button onClick={() => setNotice('')} className="bg-white text-slate-900 font-bold px-4 py-3 rounded-lg">OK</button>
        </div>
      )}

      <div className="flex-1 min-h-0 relative">
      {dialog?.kind === 'add-member' && (
        <Modal title="Add family member" onClose={() => setDialog(null)}><PersonForm onSave={handleAddMember} /></Modal>
      )}
      {dialog?.kind === 'edit-member' && relations[dialog.id] && (
        <Modal title="Edit family member" onClose={() => setDialog(null)}>
          <PersonForm initial={relations[dialog.id].info} onSave={p => handleEditMember(dialog.id, p)} onDelete={() => handleDeleteMember(dialog.id)} />
        </Modal>
      )}
      {dialog?.kind === 'real-message' && relations[dialog.id]?.info.phone && (
        <Modal title={`Message ${relations[dialog.id].info.name}`} onClose={() => setDialog(null)}>
          <RealMessage name={relations[dialog.id].info.name} phone={relations[dialog.id].info.phone!} medicineSummary={todaySummary(medications, now)} />
        </Modal>
      )}
      {dialog?.kind === 'add-reminder' && (
        <Modal title="Add a reminder" onClose={() => setDialog(null)}><ReminderForm onSave={handleAddReminder} /></Modal>
      )}
      {dialog?.kind === 'emergency' && (
        <Modal title="Emergency contact" onClose={() => setDialog(null)}>
          <PersonForm
            emergency
            initial={{ name: profile.medical.emergencyContactName, relationship: profile.medical.emergencyContactRelation, phone: profile.medical.emergencyContactPhone }}
            onSave={handleSaveEmergency}
          />
        </Modal>
      )}

      <div inert={dialog !== null} className="h-full flex flex-col">
      <div className="flex-1 overflow-hidden relative">
        {activeTab === 'chats' && (
          selectedFolder ? (
            <ChatDetailView 
              folder={selectedFolder}
              onBack={() => setSelectedChatId(null)}
              onSendMessage={handleSendMessage}
            />
          ) : (
            <ChatsView 
              relations={relationsList.filter(r => !isClinician(r.info.name, r.info.relationship))}
              onOpenChat={handleOpenChat}
              onGoToFamily={() => setActiveTab('family')}
            />
          )
        )}
        {activeTab === 'family' && (
          <FamilyView
            members={relationsList}
            onOpenChat={handleOpenChat}
            onRealMessage={id => setDialog({ kind: relations[id].info.phone ? 'real-message' : 'edit-member', id })}
            onEditMember={id => setDialog({ kind: 'edit-member', id })}
            onAddMember={() => setDialog({ kind: 'add-member' })}
          />
        )}
        {activeTab === 'meds' && (
          <MedsView
            medications={medications}
            doses={doses}
            alerts={alerts}
            onEnableAlerts={async () => setAlerts(await enableAlerts())}
            onAddToCalendar={handleAddToCalendar}
            onMedAction={(id, action) => handleMedAction(id, action, doses[id]?.date ?? toLocalDateString(now))}
            onMedUndo={id => handleMedUndo(id, doses[id]?.date ?? toLocalDateString(now))}
            onAddSchedule={handleAddSchedule}
            onAddManually={() => setDialog({ kind: 'add-reminder' })}
            onRemove={handleRemoveReminder}
          />
        )}
        {activeTab === 'stats' && (
          <StatsView
            medications={medications}
            onExportCSV={generateCSV}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            onResetDemo={reloadDemo}
            onEditEmergency={() => setDialog({ kind: 'emergency' })}
            apiKeyConfigured={!!userApiKey}
            onSaveApiKey={handleSaveApiKey}
            onClearApiKey={handleClearApiKey}
          />
        )}
      </div>
      <nav aria-label="Main" className="bg-white border-t border-slate-200 flex justify-around p-2 pb-safe">
        {(['chats','family','meds','stats','profile'] as Tab[]).map(t => (
            <button key={t} aria-current={activeTab === t ? 'page' : undefined} onClick={() => { setActiveTab(t); setSelectedChatId(null); }} className={`flex flex-col items-center p-2 ${activeTab === t ? 'text-emerald-700' : 'text-slate-600'}`}>
                {t === 'chats' && <MessageCircle className="w-6 h-6 mb-1" />}
                {t === 'family' && <Users className="w-6 h-6 mb-1" />}
                {t === 'meds' && <Pill className="w-6 h-6 mb-1" />}
                {t === 'stats' && <BarChart2 className="w-6 h-6 mb-1" />}
                {t === 'profile' && <User className="w-6 h-6 mb-1" />}
                <span className="text-xs font-bold capitalize">{t}</span>
            </button>
        ))}
      </nav>
      </div>
      </div>
    </div>
  );
}
