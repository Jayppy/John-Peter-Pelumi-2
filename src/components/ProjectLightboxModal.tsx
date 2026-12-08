import { useEffect, useState } from 'react';
import { ExternalLink, Film } from 'lucide-react';
import { useConsentAnalytics } from '../contexts/ConsentAnalyticsContext';
import { sanitizeExternalUrl } from '../services/urlUtils';
import type { CreativeProject } from '../types/platform';
import { SafeImage } from '../components/SafeImage';
import { NotificationMessage } from './ui/FeedbackStates';
import { Modal } from './ui/Modal';

interface ProjectLightboxModalProps {
  project: CreativeProject | null;
  studioUrl: string;
  sourcePath: string;
  onClose: () => void;
}

export function ProjectLightboxModal({
  project,
  studioUrl,
  sourcePath,
  onClose,
}: ProjectLightboxModalProps) {
  const { trackEvent } = useConsentAnalytics();
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
  }, [project?.id, project?.videoPreviewUrl]);

  if (!project) return null;

  const safeVideo = sanitizeExternalUrl(project.videoPreviewUrl);
  const safeThumb = sanitizeExternalUrl(project.thumbnailUrl);
  const safeExternal = sanitizeExternalUrl(project.externalUrl);

  const metaLine = [
    project.category,
    project.clientName ? `Artist / Client: ${project.clientName}` : '',
    project.featured ? 'Featured Work' : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Modal
      open={Boolean(project)}
      onClose={onClose}
      title={project.title}
      subtitle={metaLine}
      size="xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <a
            href={studioUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('studio74_click', sourcePath)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
          >
            <span>Explore 74 Studio</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <div className="flex flex-wrap items-center gap-3">
            {safeExternal ? (
              <a
                href={safeExternal}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('studio74_click', sourcePath, project.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <span>View Project</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                External project link not provided
              </span>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="aspect-video w-full overflow-hidden border border-[var(--border-hairline)] bg-[#070B14] flex items-center justify-center">
          {safeVideo && !videoFailed ? (
            <video
              key={safeVideo}
              src={safeVideo}
              poster={safeThumb || undefined}
              controls
              playsInline
              preload="metadata"
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-contain bg-black"
            />
          ) : safeThumb ? (
            <SafeImage
              src={safeThumb}
              alt={project.title}
              fallbackLabel={project.title}
              className="w-full h-full object-contain bg-[#0A1324]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-8 text-center text-[var(--text-muted)] space-y-2">
              <Film className="w-8 h-8 opacity-60" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-sm font-medium text-[#E2DDD5]">{project.title}</p>
              <p className="text-xs text-[#94A3B8]">
                Visual preview media is pending upload by 74 Studio.
              </p>
            </div>
          )}
        </div>

        {safeVideo && videoFailed && (
          <NotificationMessage
            tone="warning"
            title="Video Preview Unavailable"
            message="The linked preview video could not be played directly in this browser. Showing available cover artwork instead."
          />
        )}

        <div className="space-y-2">
          {project.description ? (
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {project.description}
            </p>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              No written project brief has been added for this release yet.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
