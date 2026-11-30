import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Lock, ShieldAlert } from 'lucide-react';
import type { Story } from '../../types/archive';
import { formatIndonesianDate } from '../../lib/calendar/calendar2026';
import { EditorialImage } from '../ui/EditorialImage';
import { StoryBlockRenderer } from '../stories/StoryBlockRenderer';
import { Button } from '../ui/primitives';
import { BlurFadeReveal, ScrambleText, SplitTextReveal } from '../motion/TextChoreography';
import {
  ChronicleDivider,
  ClipReveal,
  MagneticWrapper,
  ParallaxFrame,
  TiltSpotlightCard,
} from '../motion/InteractivePrimitives';
import { AmbientParticlesCanvas } from '../motion/AmbientParticlesCanvas';
import { useMotionSettings } from '../motion/MotionProvider';

interface ShareStoryPageProps {
  token: string;
  onNavigate: (path: string) => void;
}

export function ShareStoryPage({ token, onNavigate }: ShareStoryPageProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Inject noindex meta dynamically for unlisted share pages
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);

    fetch(`/api/share/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Tautan tidak valid');
        }
        setStory(json.story);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });

    return () => {
      meta.remove();
    };
  }, [token]);

  if (loading) {
    return (
      <main className="dark min-h-screen bg-[#171916] text-[#F4F0E7] flex flex-col items-center justify-center gap-4 p-6">
        <motion.svg
          aria-hidden="true"
          width="42"
          height="42"
          viewBox="0 0 42 42"
          fill="none"
          className="text-[#B99B69]"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 8, ease: 'linear', repeat: Infinity }}
        >
          <circle cx="21" cy="21" r="19" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" opacity="0.55" />
          <circle cx="21" cy="21" r="11" stroke="currentColor" strokeWidth="1" opacity="0.8" />
        </motion.svg>
        <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">MEMVALIDASI TAUTAN PRIVAT...</p>
      </main>
    );
  }

  if (error || !story) {
    return (
      <main className="dark relative overflow-hidden min-h-[100dvh] bg-[#171916] text-[#F4F0E7] flex items-center justify-center p-4 sm:p-6">
        <AmbientParticlesCanvas
          density={20}
          color="185, 155, 105"
          connectLines
          className="opacity-70"
        />
        <BlurFadeReveal immediate className="relative z-10 w-full max-w-md">
          <TiltSpotlightCard
            maxTilt={2}
            spotlightColor="rgba(185, 155, 105, 0.14)"
            className="border border-[#F4F0E7]/15 bg-[#292B26]/50 p-6 sm:p-8 rounded-sm text-center space-y-5"
          >
            <ShieldAlert className="h-9 w-9 mx-auto text-[#B99B69]" strokeWidth={1.25} />
            <h1 className="font-editorial text-3xl font-medium">Akses Tautan Tidak Tersedia</h1>
            <p className="text-sm text-[#A6A49B] leading-relaxed">
              {error || 'Tautan privat ini mungkin sudah dicabut oleh pemilik arsip atau masa berlakunya telah berakhir.'}
            </p>
            <MagneticWrapper strength={4} sheen className="rounded-sm">
              <Button variant="gold" onClick={() => onNavigate('/')}>
                Kembali ke Beranda Arsip
              </Button>
            </MagneticWrapper>
          </TiltSpotlightCard>
        </BlurFadeReveal>
      </main>
    );
  }

  return (
    <main className="dark relative overflow-hidden min-h-[100dvh] bg-[#171916] text-[#F4F0E7] py-8 sm:py-12 px-4 sm:px-6">
      <AmbientParticlesCanvas
        density={24}
        color="185, 155, 105"
        connectLines
        className="opacity-65"
      />
      <article className="relative z-10 mx-auto max-w-3xl space-y-10">
        <header className="space-y-4 border-b border-[#F4F0E7]/12 pb-8">
          <BlurFadeReveal immediate>
            <div className="flex flex-wrap items-center gap-2 font-mono-meta text-xs text-[#B99B69]">
              <Lock className="h-3.5 w-3.5" />
              <ScrambleText text="TAUTAN PRIVAT TERLINDUNGI" immediate durationMs={550} />
              <span aria-hidden="true">·</span>
              <span className="text-[#A6A49B]">{formatIndonesianDate(story.story_date)}</span>
              {story.category_name && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{story.category_name}</span>
                </>
              )}
            </div>
          </BlurFadeReveal>
          <SplitTextReveal
            as="h1"
            text={story.title}
            immediate
            delay={0.08}
            className="font-editorial text-4xl md:text-6xl font-medium leading-tight text-balance"
          />
          {story.subtitle && (
            <BlurFadeReveal immediate delay={0.2}>
              <p className="text-base text-[#A6A49B] leading-relaxed">{story.subtitle}</p>
            </BlurFadeReveal>
          )}
        </header>

        {story.cover_image_url && (
          <ClipReveal direction="bottom" immediate delay={0.14} className="rounded-sm border border-[#F4F0E7]/12">
            <ParallaxFrame offsetY={20}>
              <EditorialImage
                src={
                  story.cover_image_url.startsWith('/api/media/serve/')
                    ? `${story.cover_image_url}?token=${encodeURIComponent(token)}`
                    : story.cover_image_url
                }
                alt={story.title}
                title={story.title}
                priority
                aspectClass="aspect-[16/9]"
              />
            </ParallaxFrame>
          </ClipReveal>
        )}

        <ChronicleDivider gold />

        <StoryBlockRenderer blocks={story.blocks} shareToken={token} />

        {story.closing_note && (
          <BlurFadeReveal className="pt-8 border-t border-[#F4F0E7]/12">
            <p className="font-editorial text-xl italic text-[#E7DFD0]">{story.closing_note}</p>
          </BlurFadeReveal>
        )}
      </article>
    </main>
  );
}
