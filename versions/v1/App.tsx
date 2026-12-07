import React from 'react';

/**
 * Version 1 Baseline Placeholder (preserved for REVERT NOW rollback).
 * Restores a minimal classic Sankalp task workspace while preserving all user data in localStorage.
 */
export default function SankalpV1App() {
  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', padding: '2rem', maxWidth: 960, margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>SANKALP (v1 Baseline)</h1>
          <p style={{ color: '#64748b', margin: '0.25rem 0 0' }}>Plan • Focus • Achieve — Preserved Baseline</p>
        </div>
      </header>
      <p style={{ color: '#334155' }}>
        Version 1 baseline is active. All existing tasks, projects, labels, and focus records in local storage are preserved.
      </p>
    </div>
  );
}
