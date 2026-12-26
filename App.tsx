import React, { useMemo, useState } from 'react';
import { BarChart2, Loader2, MessageCircle, Pill, Trash2, User, Users } from 'lucide-react';

import { Message, RelationFolder, RelationInfo, Reminder, UserData } from './types';

import { clearUserApiKey, generateAvatar, generatePersonaChatReply, generatePersonaVideo, getUserApiKey, parseSchedule, setUserApiKey } from './services/geminiService';
import { toLocalDateString } from './data/ram_prasad/adherence';
import { buildCalendar } from './lib/calendar';
import { aiUnavailableText } from './lib/persona';
import { toReminders } from './lib/reminders';
import { useReminders } from './lib/useReminders';
import { getFallbackAvatarUrl } from './lib/utils';

import { alertStatus, enableAlerts } from './services/alerts';
import { nanuRepo } from './services/repository';
import { escapeCsvField } from './lib/utils';

import { LoadingOverlay } from './components/LoadingOverlay';
import { Modal } from './components/Modal';
import { ChatsView } from './components/ChatsView';
import { ChatDetailView } from './components/ChatDetailView';
import { FamilyView } from './components/FamilyView';
import { MedsView } from './components/MedsView';
import { ReminderAlert } from './components/ReminderAlert';
import { StatsView } from './components/StatsView';
import { ProfileView } from './components/ProfileView';

const NO_REMINDERS: Reminder[] = [];

type Tab = 'chats' | 'family' | 'meds' | 'stats' | 'profile';

export default function App() {
  // --- State ---
  const [activeTab, setActiveTab] = useState<Tab>('chats');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);

  const [data, setData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');

  // Add Member State
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState('');
  const [newMemberAge, setNewMemberAge] = useState('');
  const [newMemberPersonality, setNewMemberPersonality] = useState('');

  // Edit Member State
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  // Fatal load error (e.g. localStorage blocked) — shown with a manual reset option
  const [loadError, setLoadError] = useState<string | null>(null);

  // Profile API key management
  const [userApiKey, setUserApiKeyState] = useState<string>(() => getUserApiKey());

  // Reminder alerts
  const [alerts, setAlerts] = useState(alertStatus);
  const { now, due, doseStates, snooze } = useReminders(data?.medications ?? NO_REMINDERS);

  // --- Initialization ---

  React.useEffect(() => {
    // Initial Load via Repository
    try {
      const d = nanuRepo.load();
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
    if (data) {
      nanuRepo.save(data);
    }
  }, [data]);

  const reloadDemo = () => {
    if (window.confirm("This will reset all data to the initial demo state. Continue?")) {
      setIsLoading(true);
      setLoadingText("Restoring folder structure...");
      nanuRepo.reset();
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
      <p className="text-red-600 font-bold text-lg mb-2">Could not load MediMitra</p>
      <p className="text-slate-500 mb-6 max-w-xs">{loadError}</p>
      <button
        onClick={() => { nanuRepo.reset(); window.location.reload(); }}
        className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-700"
      >
        Reset data & restart
      </button>
    </div>
  );

  if (!data) return (
    <div className="h-screen flex items-center justify-center bg-slate-50 flex-col">
      <Loader2 className="animate-spin text-emerald-600 w-10 h-10 mb-4"/>
      <p className="text-slate-500 font-medium">Loading MediMitra...</p>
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
            content: aiUnavailableText(relation.info.name),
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

  const handleMedAction = (id: string, action: 'taken' | 'skipped') => {
      const today = toLocalDateString();
      setData(prev => {
          if (!prev) return null;
          return {
              ...prev,
              medications: prev.medications.map(m => m.id === id ? {
                  ...m,
                  lastActionDate: today,
                  lastActionStatus: action,
                  history: [...m.history.filter(h => h.date !== today), { date: today, status: action }]
              } : m)
          }
      });
  };

  const handleMedUndo = (id: string) => {
      const today = toLocalDateString();
      setData(prev => {
          if (!prev) return null;
          return {
              ...prev,
              medications: prev.medications.map(m => m.id === id ? {
                  ...m,
                  lastActionDate: undefined,
                  lastActionStatus: undefined,
                  history: m.history.filter(h => h.date !== today)
              } : m)
          }
      });
  };

  const handleGenerateVeo = async (msg: Message, relation: RelationInfo) => {
      setIsLoading(true);
      setLoadingText("Asking Google Veo...");
      try {
          const prompt = `Close-up of ${relation.name}, ${relation.age} years old ${relation.relationship}, saying: "${msg.content}"`;
          const videoUrl = await generatePersonaVideo(prompt, relation.photo);
          // Only persist a real URL — writing an empty one left the message
          // permanently stuck showing the generate button.
          if (!videoUrl) {
              alert("AI video generation isn't available yet. Veo API access is required for this feature.");
              return;
          }
          // Update message with video
          setData(prev => {
              if(!prev) return null;
              const rel = prev.relations[relation.id];
              return {
                  ...prev,
                  relations: {
                      ...prev.relations,
                      [relation.id]: {
                          ...rel,
                          chat: rel.chat.map(m => m.id === msg.id ? { ...m, metadata: { ...m.metadata, videoUrl } } : m)
                      }
                  }
              }
          });
      } catch(e) { alert("Video generation failed. Please try again."); }
      finally { setIsLoading(false); }
  };

  const handleAddMember = async () => {
    if (!newMemberName || !newMemberRelation) return;
    setIsLoading(true);
    setLoadingText("Creating profile picture...");
    let photo = getFallbackAvatarUrl(newMemberName);
    try {
        // AI-generated portrait, with a deterministic initials-avatar fallback.
        photo = await generateAvatar(
            newMemberName,
            newMemberAge || '40',
            newMemberRelation,
            newMemberPersonality || 'Caring'
        );
    } catch (e) {
        console.warn('Avatar generation failed, using fallback avatar.', e);
    } finally {
        setIsLoading(false);
    }

    const newId = `f_${Date.now()}`;
    const newMember: RelationFolder = {
      info: {
        id: newId,
        name: newMemberName,
        age: newMemberAge || '40',
        relationship: newMemberRelation,
        backwardRelationship: 'Relative',
        personality: newMemberPersonality || 'Caring',
        photo
      },
      chat: [],
      lastMessageTime: Date.now(),
      unreadCount: 0
    };

    setData(prev => {
      if (!prev) return null;
      return {
        ...prev,
        relations: { ...prev.relations, [newId]: newMember }
      };
    });
    setShowAddMember(false);
    setNewMemberName('');
    setNewMemberRelation('');
    setNewMemberAge('');
    setNewMemberPersonality('');
  };

  const handleEditMemberStart = (id: string, currentName: string) => {
    setEditingMemberId(id);
    setEditName(currentName);
  };

  const handleSaveMemberEdit = () => {
    if (!editingMemberId || !editName) return;
    setData(prev => {
      if (!prev) return null;
      return {
        ...prev,
        relations: {
          ...prev.relations,
          [editingMemberId]: {
            ...prev.relations[editingMemberId],
            info: { ...prev.relations[editingMemberId].info, name: editName }
          }
        }
      };
    });
    setEditingMemberId(null);
  };

  const handleDeleteMember = (id: string) => {
    if (!window.confirm("Are you sure you want to remove this person?")) return;
    setData(prev => {
        if(!prev) return null;
        const newRels = { ...prev.relations };
        delete newRels[id];
        return { ...prev, relations: newRels };
    });
    setEditingMemberId(null);
  }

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
      
      {/* Add Member Modal */}
      {showAddMember && (
        <Modal title="Add Family Member" onClose={() => setShowAddMember(false)}>
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Name</label>
                    <input autoFocus value={newMemberName} onChange={e=>setNewMemberName(e.target.value)} className="w-full border p-2 rounded-lg" placeholder="e.g. Soniya" />
                </div>
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Relationship</label>
                    <input value={newMemberRelation} onChange={e=>setNewMemberRelation(e.target.value)} className="w-full border p-2 rounded-lg" placeholder="e.g. Daughter" />
                </div>
                <div className="flex space-x-3">
                   <div className="flex-1">
                      <label className="block text-sm font-bold text-slate-700 mb-1">Age</label>
                      <input type="number" value={newMemberAge} onChange={e=>setNewMemberAge(e.target.value)} className="w-full border p-2 rounded-lg" placeholder="e.g. 35" />
                   </div>
                   <div className="flex-1">
                      <label className="block text-sm font-bold text-slate-700 mb-1">Personality</label>
                      <input value={newMemberPersonality} onChange={e=>setNewMemberPersonality(e.target.value)} className="w-full border p-2 rounded-lg" placeholder="e.g. Caring" />
                   </div>
                </div>
                <button onClick={handleAddMember} disabled={!newMemberName} className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold hover:bg-emerald-700 disabled:opacity-50">Save</button>
            </div>
        </Modal>
      )}

      {/* Edit Member Modal */}
      {editingMemberId && (
          <Modal title="Edit Member" onClose={() => setEditingMemberId(null)}>
               <div className="space-y-4">
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Name</label>
                    <input autoFocus value={editName} onChange={e=>setEditName(e.target.value)} className="w-full border p-2 rounded-lg" />
                </div>
                <div className="flex space-x-2">
                    <button onClick={() => handleDeleteMember(editingMemberId)} className="flex-1 bg-red-100 text-red-700 py-3 rounded-lg font-bold hover:bg-red-200 flex items-center justify-center"><Trash2 className="w-4 h-4 mr-2" /> Delete</button>
                    <button onClick={handleSaveMemberEdit} className="flex-1 bg-emerald-600 text-white py-3 rounded-lg font-bold hover:bg-emerald-700">Save</button>
                </div>
            </div>
          </Modal>
      )}

      <ReminderAlert due={due} onAction={handleMedAction} onSnooze={snooze} />

      <div className="flex-1 overflow-hidden relative">
        {activeTab === 'chats' && (
          selectedFolder ? (
            <ChatDetailView 
              folder={selectedFolder}
              onBack={() => setSelectedChatId(null)}
              onSendMessage={handleSendMessage}
              onGenerateVideo={handleGenerateVeo}
            />
          ) : (
            <ChatsView 
              relations={relationsList}
              onOpenChat={handleOpenChat}
              onGoToFamily={() => setActiveTab('family')}
            />
          )
        )}
        {activeTab === 'family' && (
          <FamilyView
            members={relationsList}
            onOpenChat={handleOpenChat}
            onEditMember={handleEditMemberStart}
            onAddMember={() => setShowAddMember(true)}
          />
        )}
        {activeTab === 'meds' && (
          <MedsView
            medications={medications}
            doseStates={doseStates}
            today={toLocalDateString(now)}
            alerts={alerts}
            onEnableAlerts={async () => setAlerts(await enableAlerts())}
            onAddToCalendar={handleAddToCalendar}
            onMedAction={handleMedAction}
            onMedUndo={handleMedUndo}
            onAddSchedule={handleAddSchedule}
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
            apiKeyConfigured={!!userApiKey}
            onSaveApiKey={handleSaveApiKey}
            onClearApiKey={handleClearApiKey}
          />
        )}
      </div>
      <nav className="bg-white border-t border-slate-200 flex justify-around p-2 pb-safe">
        {(['chats','family','meds','stats','profile'] as Tab[]).map(t => (
            <button key={t} onClick={() => { setActiveTab(t); setSelectedChatId(null); }} className={`flex flex-col items-center p-2 ${activeTab === t ? 'text-emerald-600' : 'text-slate-400'}`}>
                {t === 'chats' && <MessageCircle className="w-6 h-6 mb-1" />}
                {t === 'family' && <Users className="w-6 h-6 mb-1" />}
                {t === 'meds' && <Pill className="w-6 h-6 mb-1" />}
                {t === 'stats' && <BarChart2 className="w-6 h-6 mb-1" />}
                {t === 'profile' && <User className="w-6 h-6 mb-1" />}
                <span className="text-[10px] font-bold capitalize">{t}</span>
            </button>
        ))}
      </nav>
    </div>
  );
}
