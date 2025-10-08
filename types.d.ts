/**
 * Type definitions for FAMO Show Rig - Notion
 * These help AI understand the data structures
 */

// Environment Configuration
interface EnvConfig {
  NOTION_TOKEN: string;
  HUB_PAGE_ID: string;
  OVERVIEW_PAGE_ID?: string;
  METRICS_PAGE_ID?: string;
  FILM_STUDY_PAGE_ID?: string;
  PLAYBOOK_DB_ID?: string;
  CONTENT_DB_ID?: string;
  CAPSULES_DB_ID?: string;
  PLAYBOOK_VIEW_URL?: string;
  CONTENT_PIECES_VIEW_URL?: string;
  SEASON_CAPSULES_VIEW_URL?: string;
}

// Page Info Response
interface PageInfo {
  id: string;
  title: string;
  url: string;
  archived: boolean;
}

// Database Info Response
interface DatabaseInfo {
  id: string;
  title: string;
  url: string;
  archived: boolean;
}

// Content Piece (from database)
interface ContentPiece {
  id: string;
  properties: {
    Name: { title: Array<{ plain_text: string }> };
    Status?: { select?: { name: string } };
    'DoD Complete'?: { checkbox: boolean };
    'QC — Hook<3s'?: { checkbox: boolean };
    'QC — 8–10s beat'?: { checkbox: boolean };
    'QC — Color pass'?: { checkbox: boolean };
    'QC — Loudness'?: { checkbox: boolean };
    'QC — Captions'?: { checkbox: boolean };
    'QC — End-card'?: { checkbox: boolean };
    'QC — Export preset'?: { checkbox: boolean };
    'Metrics — Hook 3s (%)'?: { number: number };
    'Metrics — Hold 8–10s (%)'?: { number: number };
    'Metrics — Completion (%)'?: { number: number };
    'Metrics — Cover CTR (%)'?: { number: number };
    'Baseline — Hook 3s (%)'?: { number: number };
    'Baseline — Hold 8–10s (%)'?: { number: number };
    'Baseline — Completion (%)'?: { number: number };
    'Baseline — Cover CTR (%)'?: { number: number };
  };
  archived: boolean;
  url: string;
}

// Command Types
type SetupCommand = 'quicklinks' | 'toc' | 'reparent' | 'props' | 'run-all';
type UtilityCommand = 'audit' | 'stats' | 'clean' | 'open' | 'help';
type Command = SetupCommand | UtilityCommand;

// Stats Response
interface ContentStats {
  total: number;
  doneCount: number;
  inProgressCount: number;
  donePercentage: number;
  inProgressPercentage: number;
}

// Audit Result
interface AuditResult {
  hub: PageInfo | null;
  pages: {
    overview: PageInfo | null;
    metrics: PageInfo | null;
    filmStudy: PageInfo | null;
  };
  databases: {
    playbook: DatabaseInfo | null;
    contentPieces: DatabaseInfo | null;
    seasonCapsules: DatabaseInfo | null;
  };
}

// Block Types for Quick Links
interface BookmarkBlock {
  object: 'block';
  type: 'bookmark';
  bookmark: {
    url: string;
    caption: Array<{ type: 'text'; text: { content: string } }>;
  };
}

interface LinkToPageBlock {
  object: 'block';
  type: 'link_to_page';
  link_to_page: {
    page_id?: string;
    database_id?: string;
  };
}

// Export types for AI reference
export type {
  EnvConfig,
  PageInfo,
  DatabaseInfo,
  ContentPiece,
  Command,
  SetupCommand,
  UtilityCommand,
  ContentStats,
  AuditResult,
  BookmarkBlock,
  LinkToPageBlock,
};
