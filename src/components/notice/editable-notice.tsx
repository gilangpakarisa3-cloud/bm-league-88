'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/hooks/use-translation";
import { useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { 
  BellRing, 
  Calendar, 
  Plus, 
  Save, 
  Trash2, 
  X, 
  Zap, 
  ScrollText, 
  KeyRound, 
  Settings2,
  Scan,
  Binary
} from 'lucide-react';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from '@/components/ui/responsive-modal';
import { Skeleton } from '@/components/ui/skeleton';
import { useSharedPassword } from '@/context/password-context';
import { useGlobalSeasonTheme } from '@/context/season-theme-context';
import { cn } from '@/lib/utils';
import type { Notice } from '@/lib/types';

const NOTICE_ID = 'main';
const DEFAULT_NOTICE: Notice = {
  rules: [],
  schedule: ""
};

export function EditableNotice({ className, isBento = false }: { className?: string; isBento?: boolean }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { theme } = useGlobalSeasonTheme();
  const { password: ADMIN_PASSWORD, isLoaded: isPasswordLoaded } = useSharedPassword();

  const noticeRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'notices', NOTICE_ID) : null),
    [firestore]
  );
  
  const { data: noticeData, isLoading } = useDoc<Notice>(noticeRef);

  const [isEditing, setIsEditing] = useState(false);
  const [editableRules, setEditableRules] = useState<string[]>([]);
  const [editableSchedule, setEditableSchedule] = useState<string>('');
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');

  useEffect(() => {
    if (noticeData) {
      setEditableRules(noticeData.rules || []);
      setEditableSchedule(noticeData.schedule || '');
    } else {
      setEditableRules(DEFAULT_NOTICE.rules);
      setEditableSchedule(DEFAULT_NOTICE.schedule);
    }
  }, [noticeData]);

  const handleAddRule = () => {
    setEditableRules([...editableRules, '']);
  };

  const handleRuleChange = (index: number, value: string) => {
    const newRules = [...editableRules];
    newRules[index] = value;
    setEditableRules(newRules);
  };

  const handleRemoveRule = (index: number) => {
    const newRules = editableRules.filter((_, i) => i !== index);
    setEditableRules(newRules);
  };

  const handleSave = () => {
    if (!firestore) return;
    const docRef = doc(firestore, 'notices', NOTICE_ID);
    
    const noticeToSave: Notice = {
      rules: editableRules.filter(rule => rule.trim() !== ''),
      schedule: editableSchedule,
    };
    
    setDocumentNonBlocking(docRef, noticeToSave, { merge: true });
    setIsEditing(false);
    toast({
      title: t('notice_updated_title'),
      description: t('notice_updated_desc'),
    });
  };

  const handleCancel = () => {
    if (noticeData) {
      setEditableRules(noticeData.rules || []);
      setEditableSchedule(noticeData.schedule || '');
    } else {
      setEditableRules(DEFAULT_NOTICE.rules);
      setEditableSchedule(DEFAULT_NOTICE.schedule);
    }
    setIsEditing(false);
  };
  
  const handlePasswordCheck = () => {
    if (passwordInput === ADMIN_PASSWORD) {
      setPasswordPromptOpen(false);
      setIsEditing(true);
      setPasswordInput('');
      if (noticeData) {
        setEditableRules(noticeData.rules || []);
        setEditableSchedule(noticeData.schedule || '');
      }
    } else {
      toast({
        variant: "destructive",
        title: t('incorrect_password'),
      });
      setPasswordInput('');
    }
  };

  if (isLoading || !isPasswordLoaded) {
    return <NoticeSkeleton />;
  }

  const displayRules = isEditing ? editableRules : (noticeData?.rules ?? []);
  const displaySchedule = isEditing ? editableSchedule : (noticeData?.schedule ?? '');

  return (
    <>
      <div className={cn(
        "bg-black/40 border-2 border-white/5 shadow-2xl rounded-2xl sm:rounded-[2.5rem] overflow-hidden relative backdrop-blur-3xl group/notice w-full",
        className
      )}>
        {/* HUD Pattern Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none" />
        
        {/* HUD Decoration Corner */}
        <div 
          className="absolute top-0 left-0 w-16 h-16 border-t-4 border-l-4 rounded-tl-2xl sm:rounded-tl-[2.5rem] pointer-events-none transition-colors duration-700" 
          style={{ borderColor: `${theme.primaryHex}4d` }}
        />
        
        <div className="absolute top-4 right-4 z-30">
          {isEditing ? (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCancel} className="font-black text-[10px] uppercase tracking-widest h-9 sm:h-10 bg-black/60 border-white/10 px-3 sm:px-4 -skew-x-[12deg] rounded-none">
                <span className="skew-x-[12deg] flex items-center"><X className="mr-1.5 h-3.5 w-3.5" /> {t('cancel')}</span>
              </Button>
              <Button 
                size="sm" 
                onClick={handleSave} 
                style={{ 
                  backgroundColor: theme.primaryHex, 
                  color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000', 
                  boxShadow: `0 0 15px ${theme.primaryHex}66` 
                }}
                className="font-black text-[10px] uppercase tracking-widest h-9 sm:h-10 px-3 sm:px-4 -skew-x-[12deg] rounded-none border-r-4 border-black/20 hover:brightness-110"
              >
                <span className="skew-x-[12deg] flex items-center"><Save className="mr-1.5 h-3.5 w-3.5" /> {t('save')}</span>
              </Button>
            </div>
          ) : (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPasswordPromptOpen(true)} 
              className="font-black text-[10px] uppercase tracking-widest h-9 sm:h-10 bg-black/60 border-white/10 hover:bg-white/5 transition-all px-3 sm:px-4 -skew-x-[12deg] rounded-none group/edit"
            >
              <span className="skew-x-[12deg] flex items-center">
                <Settings2 
                  className="h-3.5 w-3.5 mr-1.5 group-hover/edit:rotate-90 transition-transform duration-500" 
                  style={{ color: theme.primaryHex }}
                />
                <span className="hidden xs:inline">{t('edit_notice')}</span>
              </span>
            </Button>
          )}
        </div>

        <div className={cn(
          "grid relative z-10",
          isBento ? "grid-cols-1" : "md:grid-cols-[280px_1fr]"
        )}>
          {/* Left Panel: Identity */}
          <div className={cn(
            "flex items-center text-center bg-black/20 border-b border-white/5 relative overflow-hidden",
            isBento 
              ? "py-3 px-4 sm:px-6 flex-row justify-between border-r-0" 
              : "p-8 sm:p-12 flex-col justify-center gap-4 md:border-b-0 md:border-r"
          )}>
            {/* Background Phantom Icon */}
            {!isBento && <BellRing className="absolute -bottom-6 -left-6 w-48 h-48 text-white/[0.02] -rotate-12 pointer-events-none" />}
            
            <div className={cn("flex items-center", isBento ? "gap-2.5" : "flex-col gap-2 mb-2")}>
              <div className="relative">
                <div 
                  className="absolute -inset-2 rounded-full blur-xl animate-pulse" 
                  style={{ backgroundColor: `${theme.primaryHex}33` }}
                />
                <div 
                  className={cn(
                    "rounded-xl border relative z-10",
                    isBento ? "p-2" : "p-5 rounded-2xl border-2"
                  )}
                  style={{
                    backgroundColor: `${theme.primaryHex}1a`,
                    borderColor: `${theme.primaryHex}4d`,
                    color: theme.primaryHex,
                    boxShadow: `0 0 20px ${theme.primaryHex}33`
                  }}
                >
                  <ScrollText className={cn(isBento ? "w-4 h-4" : "w-10 h-10")} />
                </div>
              </div>
              
              <div className={cn("space-y-0.5", isBento ? "text-left" : "text-center")}>
                <h2 className={cn("font-headline font-black text-white uppercase tracking-normal pr-2 leading-none", isBento ? "text-base sm:text-lg" : "text-2xl")}>{t('notice')}</h2>
                <div className="flex items-center gap-1.5">
                  <div 
                    className="w-1.5 h-1.5 rounded-full animate-ping" 
                    style={{ backgroundColor: theme.primaryHex }}
                  />
                  <p 
                    className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.25em]"
                    style={{ color: `${theme.primaryHex}cc` }}
                  >
                    Tactical Briefing
                  </p>
                </div>
              </div>
            </div>

            {!isBento && (
              <div className="mt-8 flex flex-col items-center gap-2 opacity-20">
                <Binary className="w-5 h-5 text-white" />
                <div className="h-px w-12 bg-white" />
              </div>
            )}
          </div>

          {/* Right Panel: Content */}
          <div className={cn(
            "relative",
            isBento ? "p-4 sm:p-6" : "p-8 sm:p-12"
          )}>
            {isEditing ? (
              <div className="space-y-6 animate-in fade-in duration-500">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Scan className="w-4 h-4" style={{ color: theme.primaryHex }} />
                    <Label 
                      className="text-[10px] font-black uppercase tracking-[0.3em]"
                      style={{ color: `${theme.primaryHex}cc` }}
                    >
                      Tournament Regulations Manifest
                    </Label>
                  </div>
                  <div className="space-y-3">
                    {displayRules.map((rule, index) => (
                      <div key={index} className="flex items-center gap-3 group/input">
                        <div 
                          className="h-10 w-1 flex-shrink-0 rounded-full" 
                          style={{ backgroundColor: `${theme.primaryHex}4d` }}
                        />
                        <Input
                          type="text"
                          value={rule}
                          onChange={(e) => handleRuleChange(index, e.target.value)}
                          className="flex-grow bg-black/40 border-white/10 font-bold text-sm h-12 rounded-xl focus:border-white/40"
                          placeholder={t('enter_a_rule')}
                        />
                        <Button variant="ghost" size="icon" onClick={() => handleRemoveRule(index)} className="h-12 w-12 hover:bg-red-500/10 text-white/20 hover:text-red-500 border border-white/5 transition-all rounded-xl">
                          <Trash2 className="h-5 w-5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button variant="outline" size="sm" onClick={handleAddRule} className="w-full font-black text-[10px] uppercase tracking-widest border-dashed border-white/10 hover:border-white/30 transition-all bg-white/5 h-12 rounded-xl">
                    <Plus className="mr-2 h-4 w-4"/> {t('add_rule')}
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4" style={{ color: theme.primaryHex }} />
                    <Label 
                      className="text-[10px] font-black uppercase tracking-[0.3em]"
                      style={{ color: `${theme.primaryHex}cc` }}
                    >
                      Match Schedule Transmission
                    </Label>
                  </div>
                  <Textarea
                    value={displaySchedule}
                    onChange={(e) => setEditableSchedule(e.target.value)}
                    className="bg-black/40 border-white/10 font-bold text-sm min-h-[140px] rounded-2xl resize-none p-6 focus:border-white/40"
                    placeholder={t('enter_schedule')}
                  />
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-right-8 duration-1000 flex flex-col justify-between h-full">
                <div className={cn("space-y-3", isBento ? "mb-4" : "mb-12")}>
                  <div className="flex items-center gap-2.5 mb-3">
                    <Zap 
                      className="w-4 h-4 animate-pulse" 
                      style={{ color: theme.primaryHex, fill: theme.primaryHex }}
                    />
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50">Official Guidelines Manifest</span>
                    <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
                  </div>
                  <ul className={cn(
                    "grid grid-cols-1 gap-2.5 text-xs sm:text-sm font-bold text-white/80 leading-relaxed",
                    isBento && "max-h-[220px] overflow-y-auto pr-2 scrollbar-ultra-sport"
                  )}>
                    {displayRules.length > 0 ? (
                      displayRules.map((rule, index) => (
                        <li key={index} className="flex items-start gap-3 group/item p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/20 transition-all duration-300 hover:translate-x-0.5">
                          <div 
                            className="mt-1.5 w-1.5 h-1.5 rounded-full group-hover/item:scale-125 transition-transform shrink-0" 
                            style={{ 
                              backgroundColor: theme.primaryHex,
                              boxShadow: `0 0 10px ${theme.primaryHex}`
                            }}
                          />
                          <span className="flex-1 tracking-tight">{rule}</span>
                        </li>
                      ))
                    ) : (
                      <div className="text-center py-6 opacity-20 border border-dashed border-white/5 rounded-xl">
                        <p className="font-black uppercase tracking-widest text-[10px]">{t('no_rules_added')}</p>
                      </div>
                    )}
                  </ul>
                </div>

                <div className="relative group/sched mt-auto">
                  <div 
                    className="absolute -inset-2 rounded-3xl blur-xl opacity-0 group-hover/sched:opacity-60 transition duration-1000" 
                    style={{ background: `linear-gradient(90deg, ${theme.primaryHex}4d, ${theme.secondaryHex || theme.primaryHex}4d)` }}
                  />
                  
                  {/* Schedule Block - Super Sport Solid Style with Dynamic Theme Colors */}
                  <div 
                    className="relative overflow-hidden rounded-2xl sm:rounded-[2rem] border-2 shadow-2xl"
                    style={{ borderColor: `${theme.primaryHex}4d` }}
                  >
                    {/* Header Banner with Season Theme */}
                    <div 
                      className="px-4 sm:px-8 py-2.5 sm:py-3 flex items-center justify-between relative overflow-hidden -skew-x-[12deg] mb-[-4px] z-20 border-r-4 border-black/20 shadow-lg ml-[-10px] w-[calc(100%+20px)]"
                      style={{ backgroundColor: theme.primaryHex }}
                    >
                      <div className="absolute top-0 right-0 w-1/2 h-full bg-black/10 -skew-x-[25deg] translate-x-1/4 pointer-events-none" />
                      <div className="flex items-center gap-2.5 sm:gap-3 relative z-10 skew-x-[12deg]">
                        <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
                        <h3 className="font-headline text-[10px] sm:text-sm font-black tracking-[0.2em] uppercase text-black leading-none pr-2">Time & Venue Briefing</h3>
                      </div>
                      <Scan className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black/40 relative z-10 skew-x-[12deg]" />
                    </div>

                    <div className={cn(
                      "bg-black/60 backdrop-blur-2xl flex flex-col sm:flex-row items-center gap-4 sm:gap-8 relative",
                      isBento ? "p-4 sm:p-6 pt-7 sm:pt-8" : "p-8 sm:p-10 pt-12"
                    )}>
                      {/* Decorative Grid Overlay */}
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:100%_6px] pointer-events-none opacity-20" />
                      
                      <div className="flex-1 text-center sm:text-left relative z-10">
                        <div className={cn(
                          "font-black uppercase tracking-tight leading-relaxed text-white/90 whitespace-pre-wrap",
                          isBento ? "text-xs sm:text-sm" : "text-sm sm:text-lg"
                        )}>
                          {displaySchedule ? displaySchedule : t('no_schedule_set')}
                        </div>
                      </div>

                      <div className="shrink-0 relative z-10">
                        <div 
                          className={cn(
                            "rounded-full border-4 group-hover/sched:scale-110 transition-transform duration-700",
                            isBento ? "p-3 sm:p-4" : "p-6"
                          )}
                          style={{
                            backgroundColor: `${theme.primaryHex}1a`,
                            borderColor: `${theme.primaryHex}4d`,
                            boxShadow: `0 0 35px ${theme.primaryHex}33`
                          }}
                        >
                          <Zap 
                            className={cn("animate-pulse", isBento ? "w-6 h-6 sm:w-8 sm:h-8" : "w-10 h-10")} 
                            style={{ color: theme.primaryHex, fill: theme.primaryHex }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ResponsiveModal open={passwordPromptOpen} onOpenChange={setPasswordPromptOpen}>
        <ResponsiveModalContent 
          dialogClassName="max-w-[calc(100vw-32px)] sm:max-w-md border-4 bg-[#0A192F]/95 backdrop-blur-3xl rounded-none shadow-[0_0_100px_rgba(0,0,0,0.8)]"
          style={{ borderColor: theme.primaryHex }}
        >
          <ResponsiveModalHeader className="space-y-3 sm:space-y-4">
            <div className="flex items-center gap-4 sm:gap-5" style={{ color: theme.primaryHex }}>
              <div 
                className="p-2.5 sm:p-3 rounded-2xl border-2 shrink-0"
                style={{ 
                  backgroundColor: `${theme.primaryHex}1a`,
                  borderColor: `${theme.primaryHex}4d` 
                }}
              >
                <KeyRound className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div className="text-left">
                <ResponsiveModalTitle className="font-headline text-xl sm:text-2xl font-black uppercase tracking-normal leading-none text-white">
                  {t('admin_auth')}
                </ResponsiveModalTitle>
                <p 
                  className="text-[10px] font-black uppercase tracking-widest mt-1"
                  style={{ color: `${theme.primaryHex}cc` }}
                >
                  Verification Required
                </p>
              </div>
            </div>
            <ResponsiveModalDescription className="font-semibold text-white/55 uppercase tracking-wider text-[11px] leading-relaxed text-left border-l-2 border-white/15 pl-3.5">
              {t('enter_admin_password_notice')}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="grid gap-5 py-5 sm:py-8">
            <div className="space-y-2.5">
              <Label htmlFor="notice-password-input" className="text-[10px] font-black uppercase tracking-[0.25em] opacity-65 ml-1">
                {t('password')} • ENCRYPTED_KEY
              </Label>
              <div className="relative group/input">
                <div 
                  className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl sm:rounded-none" 
                  style={{ 
                    backgroundColor: theme.primaryHex,
                    boxShadow: `0 0 8px ${theme.primaryHex}` 
                  }}
                />
                <Input
                  id="notice-password-input"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="h-13 sm:h-14 bg-black/60 border-white/15 rounded-xl sm:rounded-none pl-5 text-xl font-black tracking-widest focus:border-white/40"
                  style={{ color: theme.primaryHex }}
                  onKeyDown={(e) => e.key === 'Enter' && handlePasswordCheck()}
                />
              </div>
            </div>
          </div>
          <ResponsiveModalFooter>
            <Button 
              onClick={handlePasswordCheck} 
              className="w-full h-12 sm:h-14 font-black uppercase tracking-[0.2em] text-xs sm:text-sm rounded-2xl sm:rounded-none sm:border-r-4 sm:border-black/20 group/submit relative overflow-hidden active:scale-[0.98] transition-transform"
              style={{
                backgroundColor: theme.primaryHex,
                color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                boxShadow: `0 0 25px ${theme.primaryHex}55`
              }}
            >
              <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover/submit:translate-x-[100%] transition-transform duration-700" />
              <span className="relative z-10 flex items-center justify-center gap-2.5">
                <Scan className="w-4 h-4 sm:w-5 sm:h-5" />
                {t('submit')}
              </span>
            </Button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </>
  );
}

function NoticeSkeleton() {
  return (
    <div className="bg-black/40 border-2 border-white/5 rounded-[2.5rem] overflow-hidden animate-pulse">
      <div className="grid md:grid-cols-[280px_1fr]">
        <div className="p-12 bg-black/20 flex flex-col items-center gap-6 border-r border-white/5">
          <Skeleton className="w-20 h-20 rounded-2xl opacity-20" />
          <Skeleton className="h-6 w-32 opacity-10" />
        </div>
        <div className="p-12 space-y-10">
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full opacity-5 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-32 w-full opacity-10 rounded-[2rem]" />
        </div>
      </div>
    </div>
  );
}
