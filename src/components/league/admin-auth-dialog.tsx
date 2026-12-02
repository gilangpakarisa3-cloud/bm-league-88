'use client';

import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from '@/components/ui/responsive-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { KeyRound, Unlock } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { triggerHaptic } from '@/lib/haptics';

interface AdminAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  passwordInput: string;
  setPasswordInput: (val: string) => void;
  onAuthorize: () => void;
}

export const AdminAuthDialog = ({
  open,
  onOpenChange,
  passwordInput,
  setPasswordInput,
  onAuthorize,
}: AdminAuthDialogProps) => {
  const { t } = useTranslation();

  const handleSubmit = () => {
    triggerHaptic('medium');
    onAuthorize();
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent
        dialogClassName="max-w-[94vw] sm:max-w-md p-0 overflow-hidden border-2 border-primary/40 bg-[#070B14]/98 backdrop-blur-3xl rounded-3xl shadow-[0_0_100px_rgba(204,253,1,0.3)]"
      >
        <div className="hidden md:block absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_20px_rgba(204,253,1,0.9)] pointer-events-none" />

        <div className="pt-1 pb-2 md:p-7 space-y-5 sm:space-y-6">
          <ResponsiveModalHeader className="space-y-2 text-left pb-0">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-primary/15 border border-primary/40 text-primary flex items-center justify-center shadow-[0_0_20px_rgba(204,253,1,0.28)] shrink-0">
                <KeyRound className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <ResponsiveModalTitle className="text-lg sm:text-xl font-black uppercase tracking-tight font-headline text-white">
                  {t('admin_auth')}
                </ResponsiveModalTitle>
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-primary/85 font-mono mt-0.5">
                  SECURITY_PROTOCOL // LEVEL_4
                </p>
              </div>
            </div>
            <ResponsiveModalDescription className="text-xs text-white/60 leading-relaxed pt-1">
              {t('admin_auth_desc')}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>

          <div className="space-y-2">
            <Label
              htmlFor="admin-password-input"
              className="text-[10px] font-black uppercase tracking-[0.22em] text-white/50 font-mono"
            >
              ENCRYPTED_SECURITY_KEY
            </Label>
            <div className="relative group/input">
              <Input
                id="admin-password-input"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="h-13 bg-black/60 border border-white/15 group-hover/input:border-primary/40 focus:border-primary rounded-2xl text-xl font-mono font-black text-primary px-4 tracking-[0.3em] transition-all shadow-inner"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
            </div>
          </div>

          <ResponsiveModalFooter className="flex-col gap-2 sm:flex-col pt-1">
            <Button
              onClick={handleSubmit}
              className="w-full h-12 font-headline font-black tracking-wider text-xs uppercase rounded-2xl shadow-[0_0_30px_rgba(204,253,1,0.4)] text-black bg-primary hover:bg-primary/90 active:scale-[0.98] transition-all ios-spring flex items-center justify-center gap-2 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              <span>AUTHORIZE PROTOCOL // BUKA ADMIN</span>
            </Button>
          </ResponsiveModalFooter>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
};
