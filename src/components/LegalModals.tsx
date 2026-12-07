import React from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms' | 'security' | 'disclaimer' | null;

export const LegalFooter: React.FC<{ onOpenDoc: (doc: LegalDocType) => void }> = ({
  onOpenDoc,
}) => {
  return (
    <footer
      className="mt-3 pt-2 border-t border-[#E2E4F4]/80 dark:border-[#26214A] flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-[#6E6A90] dark:text-[#9690BC] pr-20"
      aria-label="Copyright and Legal Notice"
    >
      <span>&copy; 2026 SANKALP. All rights reserved.</span>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onOpenDoc('privacy')}
          className="hover:text-[#6D4AFF] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
        >
          Privacy Policy
        </button>
        <button
          type="button"
          onClick={() => onOpenDoc('terms')}
          className="hover:text-[#6D4AFF] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
        >
          Terms of Service
        </button>
        <button
          type="button"
          onClick={() => onOpenDoc('security')}
          className="hover:text-[#6D4AFF] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
        >
          Security &amp; Data Safety
        </button>
        <button
          type="button"
          onClick={() => onOpenDoc('disclaimer')}
          className="hover:text-[#6D4AFF] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
        >
          Disclaimer
        </button>
      </div>
    </footer>
  );
};

export const LegalModal: React.FC<{
  doc: LegalDocType;
  onClose: () => void;
}> = ({ doc, onClose }) => {
  if (!doc) return null;

  const titles: Record<Exclude<LegalDocType, null>, string> = {
    privacy: 'Privacy Policy — SANKALP',
    terms: 'Terms of Service — SANKALP',
    security: 'Security & Google Play Data Safety',
    disclaimer: 'AI Guide & Productivity Disclaimer',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] p-5 shadow-2xl text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-[#F0F1FA] dark:border-[#2A2550]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#6D4AFF]" />
            <h3 className="text-sm font-bold text-[#1B1740] dark:text-white">{titles[doc]}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-3 max-h-[60vh] overflow-y-auto space-y-2.5 text-[#4B4670] dark:text-[#C5C1E3] leading-relaxed">
          {doc === 'privacy' && (
            <>
              <p>
                <strong>Local-First Storage:</strong> Your tasks, projects, labels, focus timers, and
                activity history are stored locally on your device so SANKALP works offline and keeps
                your data under your control.
              </p>
              <p>
                <strong>Direct On-Device Notifications:</strong> Task reminder notifications are
                strictly opt-in and scheduled locally on your browser or mobile device after you grant
                permission.
              </p>
              <p>
                <strong>Optional Usage Telemetry:</strong> Publisher builds may optionally enable
                IP-anonymized Google Analytics 4 metrics without accessing private task titles or
                notes, with zero ad SDKs.
              </p>
              <p>
                <strong>Your Rights:</strong> You may export or import a JSON backup or permanently
                erase all local data anytime under <em>Settings &rarr; Security &amp; Data Controls</em>.
              </p>
            </>
          )}

          {doc === 'terms' && (
            <>
              <p>
                <strong>Intellectual Property &amp; Anti-Tampering:</strong> &copy; 2026 SANKALP.
                All rights reserved. Only the authorized owner may modify, sign, or publish SANKALP.
                Unauthorized alteration, reverse engineering, code/malware injection, or
                redistribution of tampered builds is strictly prohibited.
              </p>
              <p>
                <strong>Your Content Ownership:</strong> You retain 100% ownership of all tasks,
                notes, and projects you create inside your workspace.
              </p>
              <p>
                <strong>Acceptable Use &amp; Security:</strong> Users must not attempt to bypass
                authentication, PIN rate limits, or CSP protections.
              </p>
              <p>
                <strong>Liability &amp; Backups:</strong> Provided &ldquo;as is&rdquo;. Keep
                periodic JSON backups of critical deadlines via <em>Settings &rarr; Export JSON</em>.
              </p>
            </>
          )}

          {doc === 'security' && (
            <>
              <p>
                <strong>Transport &amp; Headers:</strong> Enforces HTTPS, strict Content Security
                Policy (CSP) across both web headers and production builds, clickjacking protection (
                <code>X-Frame-Options: DENY</code>), <code>nosniff</code> MIME protection, and strict
                referrer policy.
              </p>
              <p>
                <strong>Schema Validation &amp; Sanitization:</strong> Input and{' '}
                <code>localStorage</code> hydration validate task priorities, dates, project links,
                and control characters on every load.
              </p>
              <p>
                <strong>Brute-Force &amp; Cryptographic Protection:</strong> Passwords and optional
                4-digit App Lock PINs use salted Web Crypto PBKDF2 / SHA-256 hashes with persistent
                5-attempt / 30-second lockout cooldowns.
              </p>
              <p>
                <strong>Play Store Hardening:</strong> Android WebView enforces{' '}
                <code>allowMixedContent: false</code>, release debugging disabled, and zero
                third-party ad SDKs.
              </p>
            </>
          )}

          {doc === 'disclaimer' && (
            <>
              <p>
                <strong>AI Guide &amp; Prompt Tasks:</strong> SANKALP&apos;s AI Guide explains
                interface components and parses text prompts into task entries. Always verify
                extracted dates, priorities, and exam or project deadlines.
              </p>
              <p>
                <strong>Copyright &amp; Open Source:</strong> Built with React, TypeScript, Vite,
                Tailwind CSS, and Lucide Icons under their respective open-source licenses.
              </p>
            </>
          )}
        </div>

        <div className="pt-3 border-t border-[#F0F1FA] dark:border-[#2A2550] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a
              href="/privacy-policy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6D4AFF] hover:underline"
            >
              <span>Full Privacy Page</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/terms-of-service.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6D4AFF] hover:underline"
            >
              <span>Full Terms Page</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#6D4AFF] text-white font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
