import React from 'react';
import { Link } from 'react-router-dom';
import { LinkedinIcon, UserSquareIcon } from 'lucide-react';
import { profile } from '../data/profile';
import { tt } from '@/i18n/translate';

export function SiteFooter() {
  return (
    <footer className="w-full border-t-2 border-ink-800 bg-paper">
      <div className="mx-auto flex max-w-shell flex-col items-center justify-between gap-5 px-6 py-8 sm:flex-row lg:px-8">
        <p className="font-mono text-micro uppercase text-ink-400">
          © {new Date().getFullYear()}{" "}{tt("{{project}} — conçu et développé par {{name}}", { project: profile.project, name: profile.name })}</p>
        <ul className="flex items-center gap-2">
          <li>
            <Link
              to="/portfolio"
              aria-label={tt("Portfolio de {{name}}", { name: profile.name })}
              title={tt("Portfolio de {{name}}", { name: profile.name })}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink-800 bg-accent-400 text-ink-900 transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
              
              <UserSquareIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </li>
          <li>
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={tt("Profil LinkedIn")}
              title={tt("Profil LinkedIn")}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink-800 bg-paper text-ink-800 transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
              
              <LinkedinIcon className="h-4 w-4" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </div>
    </footer>);

}