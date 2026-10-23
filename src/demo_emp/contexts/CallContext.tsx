import React, { useState, createContext, useContext } from 'react';
interface MeetMeta {
  id: string;
  titre: string;
  duration_min: number;
  scheduled_at: string;
  is_moderator: boolean;
}
interface CallContextType {
  meet: MeetMeta | null;
  view: 'minimized' | 'expanded';
  setView: (v: 'minimized' | 'expanded') => void;
  joinMeet: (id: string, meta: MeetMeta) => void;
  leaveMeet: () => void;
}
const CallContext = createContext<CallContextType | null>(null);
export function CallProvider({ children }: {children: React.ReactNode;}) {
  const [meet, setMeet] = useState<MeetMeta | null>(null);
  const [view, setView] = useState<'minimized' | 'expanded'>('expanded');
  const joinMeet = (id: string, meta: MeetMeta) => {
    setMeet(meta);
    setView('expanded');
  };
  const leaveMeet = () => {
    setMeet(null);
  };
  return (
    <CallContext.Provider
      value={{
        meet,
        view,
        setView,
        joinMeet,
        leaveMeet
      }}>
      
      {children}
    </CallContext.Provider>);

}
export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be used within CallProvider');
  return ctx;
}