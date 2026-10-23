import React from 'react';
import { Link } from 'react-router-dom';
import { useExtensionCatalog } from '../hooks/useExtensionCatalog';
import { EXTENSIONS_BASE_PATH, extensionGuidePath } from '../lib/extensionsEndpoints';

export function FooterExtensions() {
  const { items } = useExtensionCatalog();

  return (
    <div>
      <h4 className="font-bold text-white mb-4">Extensions</h4>
      <ul className="space-y-2 text-sm text-ink-400">
        {items.slice(0, 5).map((ext) => (
          <li key={ext.key}>
            <Link
              to={extensionGuidePath(ext.slug)}
              className="hover:text-accent-400 transition-colors"
            >
              {ext.name}
            </Link>
          </li>
        ))}
        <li>
          <Link to={EXTENSIONS_BASE_PATH} className="hover:text-accent-400 transition-colors">
            Tout le marketplace
          </Link>
        </li>
      </ul>
    </div>
  );
}