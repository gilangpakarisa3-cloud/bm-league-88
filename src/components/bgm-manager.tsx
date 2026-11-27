'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Music,
  Upload,
  Trash2,
  Loader2,
  CheckCircle2,
  Disc3,
  AlertCircle,
  HardDrive,
} from 'lucide-react';
import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { useFirebaseApp, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  BGM_CACHE_CONTROL,
  BGM_COLLECTION,
  BGM_MAX_TRACKS,
  BGM_SETTINGS_COLLECTION,
  BGM_SETTINGS_DOC_ID,
  BGM_STORAGE_FOLDER,
  DEFAULT_BGM_URL,
  type BgmSettings,
  type BgmTrack,
  formatFileSize,
  getBgmStorage,
  validateMp3File,
} from '@/lib/bgm';

const DEFAULT_SELECT_VALUE = '__default__';

export function BgmManager() {
  const firebaseApp = useFirebaseApp();
  const firestore = useFirestore();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tracks, setTracks] = useState<BgmTrack[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [trackName, setTrackName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isUpdatingSelection, setIsUpdatingSelection] = useState(false);

  useEffect(() => {
    if (!firestore) return;

    const tracksQuery = query(
      collection(firestore, BGM_COLLECTION),
      orderBy('createdAt', 'desc')
    );

    const unsubTracks = onSnapshot(
      tracksQuery,
      (snap) => {
        const list: BgmTrack[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name || 'Untitled MP3',
            url: data.url || '',
            storagePath: data.storagePath || '',
            size: typeof data.size === 'number' ? data.size : 0,
            createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
          };
        });
        setTracks(list);
        setIsLoading(false);
      },
      (err) => {
        console.error('Failed to load BGM tracks:', err);
        setIsLoading(false);
      }
    );

    const settingsRef = doc(firestore, BGM_SETTINGS_COLLECTION, BGM_SETTINGS_DOC_ID);
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as BgmSettings;
          setActiveTrackId(data.activeTrackId || null);
        } else {
          setActiveTrackId(null);
        }
      },
      (err) => {
        console.error('Failed to load BGM settings:', err);
      }
    );

    return () => {
      unsubTracks();
      unsubSettings();
    };
  }, [firestore]);

  const isQuotaFull = tracks.length >= BGM_MAX_TRACKS;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validationError = validateMp3File(file);
    if (validationError) {
      toast({
        variant: 'destructive',
        title: 'File Tidak Valid',
        description: validationError,
      });
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    if (!trackName.trim()) {
      setTrackName(file.name.replace(/\.mp3$/i, ''));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !firebaseApp || !selectedFile) return;

    if (isQuotaFull) {
      toast({
        variant: 'destructive',
        title: 'Kuota Penuh',
        description: `Maksimal ${BGM_MAX_TRACKS} lagu tersimpan. Hapus lagu lama terlebih dahulu.`,
      });
      return;
    }

    const validationError = validateMp3File(selectedFile);
    if (validationError) {
      toast({
        variant: 'destructive',
        title: 'File Tidak Valid',
        description: validationError,
      });
      return;
    }

    const cleanName = (trackName.trim() || selectedFile.name.replace(/\.mp3$/i, '')).slice(0, 80);
    const safeFileName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${BGM_STORAGE_FOLDER}/${Date.now()}_${safeFileName}`;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const storage = getBgmStorage(firebaseApp);
      const storageRef = ref(storage, storagePath);

      const uploadTask = uploadBytesResumable(storageRef, selectedFile, {
        contentType: 'audio/mpeg',
        cacheControl: BGM_CACHE_CONTROL,
      });

      const downloadUrl = await new Promise<string>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            if (snapshot.totalBytes > 0) {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              setUploadProgress(pct);
            }
          },
          (error) => reject(error),
          async () => {
            try {
              const url = await getDownloadURL(uploadTask.snapshot.ref);
              resolve(url);
            } catch (err) {
              reject(err);
            }
          }
        );
      });

      const newTrackDoc = await addDoc(collection(firestore, BGM_COLLECTION), {
        name: cleanName,
        url: downloadUrl,
        storagePath,
        size: selectedFile.size,
        createdAt: Date.now(),
      });

      // Automatically set the newly uploaded track as active BGM
      await setDoc(doc(firestore, BGM_SETTINGS_COLLECTION, BGM_SETTINGS_DOC_ID), {
        activeTrackId: newTrackDoc.id,
        activeUrl: downloadUrl,
      });

      setSelectedFile(null);
      setTrackName('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      toast({
        title: 'BGM Berhasil Di-upload',
        description: `"${cleanName}" (${formatFileSize(selectedFile.size)}) kini menjadi BGM aktif.`,
      });
    } catch (error: any) {
      console.error('BGM upload failed:', error);
      toast({
        variant: 'destructive',
        title: 'Gagal Upload BGM',
        description: error?.message || 'Pastikan Firebase Storage sudah aktif dan sesuai aturan.',
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSelectBgm = async (value: string) => {
    if (!firestore) return;
    setIsUpdatingSelection(true);

    try {
      const settingsRef = doc(firestore, BGM_SETTINGS_COLLECTION, BGM_SETTINGS_DOC_ID);
      if (value === DEFAULT_SELECT_VALUE) {
        await setDoc(settingsRef, {
          activeTrackId: null,
          activeUrl: null,
        });
        toast({
          title: 'BGM Diperbarui',
          description: `Menggunakan BGM Default (${DEFAULT_BGM_URL}).`,
        });
      } else {
        const chosen = tracks.find((t) => t.id === value);
        if (!chosen) return;
        await setDoc(settingsRef, {
          activeTrackId: chosen.id,
          activeUrl: chosen.url,
        });
        toast({
          title: 'BGM Diperbarui',
          description: `Memutar "${chosen.name}".`,
        });
      }
    } catch (error: any) {
      console.error('Failed to switch BGM:', error);
      toast({
        variant: 'destructive',
        title: 'Gagal Mengganti BGM',
        description: error?.message || 'Terjadi kesalahan saat menyimpan pilihan BGM.',
      });
    } finally {
      setIsUpdatingSelection(false);
    }
  };

  const handleDeleteTrack = async (track: BgmTrack) => {
    if (!firestore || !firebaseApp) return;
    setDeletingId(track.id);

    try {
      if (track.storagePath) {
        const storage = getBgmStorage(firebaseApp);
        const fileRef = ref(storage, track.storagePath);
        try {
          await deleteObject(fileRef);
        } catch (storageErr: any) {
          if (storageErr?.code !== 'storage/object-not-found') {
            throw storageErr;
          }
        }
      }

      await deleteDoc(doc(firestore, BGM_COLLECTION, track.id));

      if (activeTrackId === track.id) {
        await setDoc(doc(firestore, BGM_SETTINGS_COLLECTION, BGM_SETTINGS_DOC_ID), {
          activeTrackId: null,
          activeUrl: null,
        });
      }

      toast({
        title: 'Lagu Dihapus',
        description: `"${track.name}" telah dihapus dari Storage & library.`,
      });
    } catch (error: any) {
      console.error('Failed to delete BGM:', error);
      toast({
        variant: 'destructive',
        title: 'Gagal Menghapus Lagu',
        description: error?.message || 'Tidak dapat menghapus file dari Firebase Storage.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const selectValue =
    activeTrackId && tracks.some((t) => t.id === activeTrackId)
      ? activeTrackId
      : DEFAULT_SELECT_VALUE;

  return (
    <div className="flex flex-col group/card relative rounded-[2rem] sm:rounded-[2.3rem] overflow-hidden border-2 border-purple-500/40 bg-gradient-to-b from-[#0D111A]/95 via-[#070A12]/95 to-[#030508]/95 backdrop-blur-3xl shadow-[0_20px_60px_rgba(0,0,0,0.8)] hover:border-purple-400/80 hover:shadow-[0_0_50px_rgba(168,85,247,0.2)] transition-all duration-500 lg:col-span-2">
      {/* Top Laser Accent */}
      <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-purple-400 to-transparent opacity-80 pointer-events-none z-20" />

      {/* Card Header */}
      <div className="py-3.5 px-6 flex items-center justify-between overflow-hidden shrink-0 shadow-md relative z-10 bg-gradient-to-r from-purple-600 via-fuchsia-500 to-purple-500 text-white">
        <div className="flex items-center gap-2.5 relative z-10">
          <div className="bg-black/25 p-1.5 rounded-xl border border-white/15 shadow-inner">
            <Music className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider font-headline leading-none">
              Background Music (BGM)
            </h2>
            <p className="text-[8px] font-black uppercase tracking-widest font-mono text-white/80 mt-0.5">
              AUDIO_STREAM_CONTROLLER // FREE_TIER_SAFE
            </p>
          </div>
        </div>

        <div
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[9px] font-black font-mono uppercase tracking-widest',
            isQuotaFull
              ? 'border-amber-300/60 bg-amber-500/25 text-amber-100'
              : 'border-white/25 bg-black/20 text-white'
          )}
        >
          <HardDrive className="w-3 h-3" />
          <span>
            {tracks.length}/{BGM_MAX_TRACKS} lagu tersimpan
          </span>
        </div>
      </div>

      {/* Card Body */}
      <CardContent className="p-6 sm:p-8 space-y-6 relative z-10">
        {/* Selector BGM Aktif */}
        <div className="p-4 sm:p-5 rounded-2xl bg-black/55 border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-[10px] font-mono font-black uppercase tracking-[0.2em] text-purple-300 flex items-center gap-2">
              <Disc3 className="w-3.5 h-3.5 animate-spin [animation-duration:6s]" />
              BGM AKTIF SAAT INI
            </Label>
            {isUpdatingSelection && (
              <span className="text-[10px] font-mono text-purple-300 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Menyimpan...
              </span>
            )}
          </div>

          <Select
            value={selectValue}
            onValueChange={handleSelectBgm}
            disabled={isLoading || isUpdatingSelection}
          >
            <SelectTrigger className="h-12 bg-black/60 border-purple-500/30 rounded-xl text-xs sm:text-sm font-bold text-white hover:border-purple-400">
              <SelectValue placeholder="Pilih BGM..." />
            </SelectTrigger>
            <SelectContent className="bg-[#0B0F19] border-purple-500/40 text-white">
              <SelectItem value={DEFAULT_SELECT_VALUE} className="font-mono text-xs">
                Default ({DEFAULT_BGM_URL})
              </SelectItem>
              {tracks.map((track) => (
                <SelectItem key={track.id} value={track.id} className="font-mono text-xs">
                  {track.name} ({formatFileSize(track.size)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Upload Form */}
        <form
          onSubmit={handleUpload}
          className="p-4 sm:p-5 rounded-2xl bg-purple-500/[0.06] border border-purple-500/25 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-black uppercase tracking-[0.2em] text-purple-300">
              UPLOAD MP3 BARU (MAKS. 5 MB)
            </span>
            <span className="text-[10px] font-mono text-white/50">
              Cache-Control: 1 Tahun (Hemat Bandwidth)
            </span>
          </div>

          {isQuotaFull && (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center gap-2.5 text-xs font-mono text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Kuota {BGM_MAX_TRACKS}/{BGM_MAX_TRACKS} lagu penuh. Hapus salah satu lagu di bawah untuk meng-upload file baru.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bgm-file-input" className="text-[10px] font-mono text-white/60 uppercase">
                File Audio (.mp3)
              </Label>
              <Input
                id="bgm-file-input"
                ref={fileInputRef}
                type="file"
                accept=".mp3,audio/mpeg"
                onChange={handleFileChange}
                disabled={isUploading || isQuotaFull}
                className="h-11 bg-black/60 border-white/15 rounded-xl text-xs text-white/80 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-purple-500/25 file:text-purple-200 hover:file:bg-purple-500/40 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bgm-name-input" className="text-[10px] font-mono text-white/60 uppercase">
                Nama Tampilan Lagu (Opsional)
              </Label>
              <Input
                id="bgm-name-input"
                type="text"
                value={trackName}
                onChange={(e) => setTrackName(e.target.value)}
                placeholder="Contoh: Champions Anthem"
                maxLength={80}
                disabled={isUploading || isQuotaFull}
                className="h-11 bg-black/60 border-white/15 rounded-xl text-xs text-white placeholder:text-white/30"
              />
            </div>
          </div>

          {isUploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono text-purple-300">
                <span>Meng-upload ke Firebase Storage...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/60 overflow-hidden border border-purple-500/30">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400 transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            disabled={!selectedFile || isUploading || isQuotaFull}
            className="w-full h-12 font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-purple-500/20 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-purple-500 hover:from-purple-400 hover:to-fuchsia-400 text-white disabled:opacity-40"
          >
            {isUploading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                UPLOADING {uploadProgress}%...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Upload className="w-4 h-4" />
                UPLOAD & JADIKAN BGM AKTIF
              </span>
            )}
          </Button>
        </form>

        {/* Daftar Lagu Tersimpan */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-mono font-black uppercase tracking-[0.2em] text-white/50 px-1">
            <span>KOLEKSI MP3 TERSIMPAN</span>
            <span>{tracks.length} FILE</span>
          </div>

          {isLoading ? (
            <div className="p-4 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-white/50 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
              Memuat daftar lagu...
            </div>
          ) : tracks.length === 0 ? (
            <div className="p-4 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-white/40 text-center">
              Belum ada MP3 yang di-upload. Saat ini menggunakan BGM Default ({DEFAULT_BGM_URL}).
            </div>
          ) : (
            <div className="space-y-2">
              {tracks.map((track) => {
                const isActive = track.id === activeTrackId;
                const isDeleting = deletingId === track.id;

                return (
                  <div
                    key={track.id}
                    className={cn(
                      'p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all',
                      isActive
                        ? 'bg-purple-500/15 border-purple-400/60'
                        : 'bg-black/45 border-white/10 hover:border-white/25'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectBgm(track.id)}
                      disabled={isUpdatingSelection || isDeleting}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      <div
                        className={cn(
                          'p-2 rounded-lg border shrink-0',
                          isActive
                            ? 'bg-purple-500/25 border-purple-400/50 text-purple-300'
                            : 'bg-white/5 border-white/10 text-white/50'
                        )}
                      >
                        {isActive ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Music className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-white truncate">
                          {track.name}
                        </p>
                        <p className="text-[10px] font-mono text-white/45">
                          {formatFileSize(track.size)}
                          {isActive && ' • AKTIF'}
                        </p>
                      </div>
                    </button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteTrack(track)}
                      disabled={isDeleting || isUploading}
                      title={`Hapus ${track.name}`}
                      className="h-9 w-9 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/15 shrink-0"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </div>
  );
}
