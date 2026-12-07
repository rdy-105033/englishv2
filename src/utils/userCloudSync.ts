import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { CardStatus, DictionaryEntry, SrsCard, StudyStats } from '../types/vocabulary';
import { toSafeWordKey } from './sharedCache';
import { getLocalDateString } from './srs';
import { isDeckUserModified, setAuthSessionHint } from './storage';
import { normalizeTags } from './tags';

const USERS_COLLECTION = 'users';
const CARDS_SUBCOLLECTION = 'cards';
const MAX_CLOUD_CARDS = 1000;

export interface CloudUserInfo {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

export function mapFirebaseUser(user: User | null): CloudUserInfo | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || '學習者',
    email: user.email || '',
    photoURL: user.photoURL || null,
  };
}

export function subscribeToAuth(callback: (user: CloudUserInfo | null) => void): () => void {
  return onAuthStateChanged(auth, (firebaseUser) => {
    setAuthSessionHint(Boolean(firebaseUser));
    callback(mapFirebaseUser(firebaseUser));
  });
}

export async function signInWithGoogleCloud(): Promise<CloudUserInfo> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  setAuthSessionHint(true);
  return mapFirebaseUser(cred.user)!;
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
  setAuthSessionHint(false);
}

function clampStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function clampInt(value: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, n));
}

function clampNum(value: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeStatus(status: unknown): CardStatus {
  if (status === 'learning' || status === 'review' || status === 'mastered') {
    return status;
  }
  return 'new';
}

function sanitizeCardEntry(entry: DictionaryEntry) {
  const safeWord = clampStr(entry.word, 80) || 'word';
  const safeSummary = clampStr(entry.coreSummaryZh, 360) || safeWord;
  const defs = (Array.isArray(entry.definitions) ? entry.definitions : [])
    .slice(0, 6)
    .map((d) => ({
      partOfSpeech: clampStr(d?.partOfSpeech, 24) || 'n.',
      meaningZh: clampStr(d?.meaningZh, 180) || safeSummary,
      nuanceNote: clampStr(d?.nuanceNote, 260),
      collocations: (Array.isArray(d?.collocations) ? d.collocations : [])
        .slice(0, 4)
        .map((c) => clampStr(c, 90))
        .filter(Boolean),
    }));

  if (defs.length === 0) {
    defs.push({
      partOfSpeech: 'n./v.',
      meaningZh: safeSummary,
      nuanceNote: '',
      collocations: [],
    });
  }

  return {
    word: safeWord,
    phoneticUS: clampStr(entry.phoneticUS, 80),
    phoneticUK: clampStr(entry.phoneticUK, 80),
    cefrLevel: clampStr(entry.cefrLevel, 16) || 'B2',
    twHighSchoolLevel: clampStr(entry.twHighSchoolLevel, 80),
    coreSummaryZh: safeSummary,
    definitions: defs,
    examples: (Array.isArray(entry.examples) ? entry.examples : []).slice(0, 4).map((ex) => ({
      english: clampStr(ex?.english, 260),
      chinese: clampStr(ex?.chinese, 220),
      contextTag: clampStr(ex?.contextTag, 40),
    })),
    memoryHook: {
      rootsAndAffixes: clampStr(entry.memoryHook?.rootsAndAffixes, 240),
      mnemonicZh: clampStr(entry.memoryHook?.mnemonicZh, 320),
    },
    wordFamily: (Array.isArray(entry.wordFamily) ? entry.wordFamily : [])
      .slice(0, 8)
      .map((w) => ({
        word: clampStr(w?.word, 60),
        partOfSpeech: clampStr(w?.partOfSpeech, 24),
        meaningZh: clampStr(w?.meaningZh, 100),
      })),
    synonyms: (Array.isArray(entry.synonyms) ? entry.synonyms : [])
      .slice(0, 8)
      .map((s) => clampStr(s, 60))
      .filter(Boolean),
    confusables: (Array.isArray(entry.confusables) ? entry.confusables : [])
      .slice(0, 5)
      .map((c) => ({
        word: clampStr(c?.word, 60),
        differenceZh: clampStr(c?.differenceZh, 240),
      })),
    examTipZh: clampStr(entry.examTipZh, 420),
  };
}

function buildCreateCardPayload(card: SrsCard, ownerId: string) {
  return {
    ownerId,
    cardId: clampStr(card.id, 100) || card.entry.word.trim().toLowerCase().slice(0, 100),
    entry: sanitizeCardEntry(card.entry),
    personalNote: clampStr(card.personalNote, 1000),
    tags: normalizeTags(card.tags),
    cardCreatedAt: clampNum(card.createdAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
    easeFactor: clampNum(card.easeFactor, 1.0, 5.0, 2.5),
    intervalDays: clampNum(card.intervalDays, 0, 36500, 0),
    repetitions: clampInt(card.repetitions, 0, 10000, 0),
    lapses: clampInt(card.lapses, 0, 10000, 0),
    dueAt: clampNum(card.dueAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
    lastReviewedAt:
      typeof card.lastReviewedAt === 'number' && Number.isFinite(card.lastReviewedAt)
        ? Math.max(0, card.lastReviewedAt)
        : null,
    status: sanitizeStatus(card.status),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function parseCloudCardDoc(data: Record<string, unknown>): SrsCard | null {
  if (typeof data.cardId !== 'string' || !data.entry || typeof data.entry !== 'object') {
    return null;
  }
  const rawEntry = data.entry as Record<string, unknown>;
  if (typeof rawEntry.word !== 'string' || !Array.isArray(rawEntry.definitions)) {
    return null;
  }
  const entry: DictionaryEntry = {
    word: rawEntry.word,
    phoneticUS: typeof rawEntry.phoneticUS === 'string' ? rawEntry.phoneticUS : '',
    phoneticUK: typeof rawEntry.phoneticUK === 'string' ? rawEntry.phoneticUK : '',
    cefrLevel: typeof rawEntry.cefrLevel === 'string' ? rawEntry.cefrLevel : 'B2',
    twHighSchoolLevel:
      typeof rawEntry.twHighSchoolLevel === 'string' ? rawEntry.twHighSchoolLevel : '',
    coreSummaryZh: typeof rawEntry.coreSummaryZh === 'string' ? rawEntry.coreSummaryZh : '',
    definitions: rawEntry.definitions as DictionaryEntry['definitions'],
    examples: Array.isArray(rawEntry.examples)
      ? (rawEntry.examples as DictionaryEntry['examples'])
      : [],
    memoryHook:
      rawEntry.memoryHook && typeof rawEntry.memoryHook === 'object'
        ? (rawEntry.memoryHook as DictionaryEntry['memoryHook'])
        : { rootsAndAffixes: '', mnemonicZh: '' },
    wordFamily: Array.isArray(rawEntry.wordFamily)
      ? (rawEntry.wordFamily as DictionaryEntry['wordFamily'])
      : [],
    synonyms: Array.isArray(rawEntry.synonyms) ? (rawEntry.synonyms as string[]) : [],
    confusables: Array.isArray(rawEntry.confusables)
      ? (rawEntry.confusables as DictionaryEntry['confusables'])
      : [],
    examTipZh: typeof rawEntry.examTipZh === 'string' ? rawEntry.examTipZh : '',
  };

  return {
    id: data.cardId,
    entry,
    personalNote: typeof data.personalNote === 'string' ? data.personalNote : '',
    tags: Array.isArray(data.tags) ? normalizeTags(data.tags.map((t) => String(t))) : [],
    createdAt: typeof data.cardCreatedAt === 'number' ? data.cardCreatedAt : Date.now(),
    easeFactor: typeof data.easeFactor === 'number' ? data.easeFactor : 2.5,
    intervalDays: typeof data.intervalDays === 'number' ? data.intervalDays : 0,
    repetitions: typeof data.repetitions === 'number' ? data.repetitions : 0,
    lapses: typeof data.lapses === 'number' ? data.lapses : 0,
    dueAt: typeof data.dueAt === 'number' ? data.dueAt : Date.now(),
    lastReviewedAt: typeof data.lastReviewedAt === 'number' ? data.lastReviewedAt : null,
    status: sanitizeStatus(data.status),
  };
}

function parseCloudStatsDoc(data: Record<string, unknown>): StudyStats {
  const today = getLocalDateString();
  const docToday = typeof data.todayDate === 'string' ? data.todayDate : today;
  const rawLastDate = typeof data.lastStudyDate === 'string' ? data.lastStudyDate : '';
  return {
    totalReviews: clampInt(data.totalReviews, 0, 1000000, 0),
    streakDays: clampInt(data.streakDays, 0, 36500, 0),
    lastStudyDate: rawLastDate || null,
    todayReviewCount: docToday === today ? clampInt(data.todayReviewCount, 0, 10000, 0) : 0,
    todayDate: today,
  };
}

function pickMoreRecentCard(localCard: SrsCard, cloudCard: SrsCard): {
  winner: SrsCard;
  source: 'local' | 'cloud';
} {
  const localRev = localCard.lastReviewedAt ?? 0;
  const cloudRev = cloudCard.lastReviewedAt ?? 0;
  if (localRev !== cloudRev) {
    return localRev > cloudRev
      ? { winner: localCard, source: 'local' }
      : { winner: cloudCard, source: 'cloud' };
  }
  if (localCard.repetitions !== cloudCard.repetitions) {
    return localCard.repetitions > cloudCard.repetitions
      ? { winner: localCard, source: 'local' }
      : { winner: cloudCard, source: 'cloud' };
  }
  if (localCard.personalNote.length !== cloudCard.personalNote.length) {
    return localCard.personalNote.length > cloudCard.personalNote.length
      ? { winner: localCard, source: 'local' }
      : { winner: cloudCard, source: 'cloud' };
  }
  const localTagCount = Array.isArray(localCard.tags) ? localCard.tags.length : 0;
  const cloudTagCount = Array.isArray(cloudCard.tags) ? cloudCard.tags.length : 0;
  if (localTagCount !== cloudTagCount) {
    return localTagCount > cloudTagCount
      ? { winner: localCard, source: 'local' }
      : { winner: cloudCard, source: 'cloud' };
  }
  return { winner: cloudCard, source: 'cloud' };
}

function mergeStats(localStats: StudyStats, cloudStats: StudyStats): {
  merged: StudyStats;
  cloudNeedsUpdate: boolean;
} {
  const today = getLocalDateString();
  const totalReviews = Math.max(localStats.totalReviews, cloudStats.totalReviews);
  const streakDays = Math.max(localStats.streakDays, cloudStats.streakDays);

  let lastStudyDate = cloudStats.lastStudyDate;
  if (
    localStats.lastStudyDate &&
    (!cloudStats.lastStudyDate || localStats.lastStudyDate > cloudStats.lastStudyDate)
  ) {
    lastStudyDate = localStats.lastStudyDate;
  }

  const localTodayCount = localStats.todayDate === today ? localStats.todayReviewCount : 0;
  const cloudTodayCount = cloudStats.todayDate === today ? cloudStats.todayReviewCount : 0;
  const todayReviewCount = Math.max(localTodayCount, cloudTodayCount);

  const merged: StudyStats = {
    totalReviews,
    streakDays,
    lastStudyDate,
    todayReviewCount,
    todayDate: today,
  };

  const cloudNeedsUpdate =
    merged.totalReviews !== cloudStats.totalReviews ||
    merged.streakDays !== cloudStats.streakDays ||
    merged.lastStudyDate !== cloudStats.lastStudyDate ||
    merged.todayReviewCount !== cloudTodayCount ||
    merged.todayDate !== cloudStats.todayDate;

  return { merged, cloudNeedsUpdate };
}

export async function reconcileCloudAccountOnSignIn(
  uid: string,
  localDeck: SrsCard[],
  localStats: StudyStats
): Promise<{
  mergedDeck: SrsCard[];
  mergedStats: StudyStats;
  knownCloudIds: Set<string>;
}> {
  const userRef = doc(db, USERS_COLLECTION, uid);
  const userPath = `${USERS_COLLECTION}/${uid}`;
  const cardsPath = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}`;

  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let cloudCardsSnap;
  try {
    const q = query(
      collection(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION),
      where('ownerId', '==', uid),
      limit(MAX_CLOUD_CARDS)
    );
    cloudCardsSnap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, cardsPath);
  }

  const cloudCardMap = new Map<string, SrsCard>();
  const knownCloudIds = new Set<string>();
  for (const d of cloudCardsSnap.docs) {
    const parsed = parseCloudCardDoc(d.data() as Record<string, unknown>);
    if (parsed) {
      const idKey = parsed.id.toLowerCase();
      cloudCardMap.set(idKey, parsed);
      knownCloudIds.add(idKey);
    }
  }

  const hasExistingProfile = userSnap.exists();
  const mergedStatsResult = hasExistingProfile
    ? mergeStats(localStats, parseCloudStatsDoc(userSnap.data() as Record<string, unknown>))
    : { merged: { ...localStats, todayDate: getLocalDateString() }, cloudNeedsUpdate: true };

  // Ensure parent /users/{uid} exists BEFORE creating any card documents (Master Gate)
  if (!hasExistingProfile) {
    try {
      await setDoc(userRef, {
        ownerId: uid,
        totalReviews: clampInt(mergedStatsResult.merged.totalReviews, 0, 1000000, 0),
        streakDays: clampInt(mergedStatsResult.merged.streakDays, 0, 36500, 0),
        lastStudyDate: clampStr(mergedStatsResult.merged.lastStudyDate ?? '', 16),
        todayReviewCount: clampInt(mergedStatsResult.merged.todayReviewCount, 0, 10000, 0),
        todayDate: clampStr(mergedStatsResult.merged.todayDate, 16) || getLocalDateString(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else if (mergedStatsResult.cloudNeedsUpdate) {
    try {
      await updateDoc(userRef, {
        totalReviews: clampInt(mergedStatsResult.merged.totalReviews, 0, 1000000, 0),
        streakDays: clampInt(mergedStatsResult.merged.streakDays, 0, 36500, 0),
        lastStudyDate: clampStr(mergedStatsResult.merged.lastStudyDate ?? '', 16),
        todayReviewCount: clampInt(mergedStatsResult.merged.todayReviewCount, 0, 10000, 0),
        todayDate: clampStr(mergedStatsResult.merged.todayDate, 16) || getLocalDateString(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  // If account already existed in cloud and local browser only has untouched starter seed, adopt cloud deck
  const localModified = isDeckUserModified();
  const shouldAdoptCloudOnly = hasExistingProfile && !localModified;

  const finalMap = new Map<string, SrsCard>();
  const createsToCommit: SrsCard[] = [];
  const updatesToCommit: SrsCard[] = [];

  for (const [idKey, cloudCard] of cloudCardMap.entries()) {
    finalMap.set(idKey, cloudCard);
  }

  if (!shouldAdoptCloudOnly) {
    for (const localCard of localDeck) {
      const idKey = localCard.id.trim().toLowerCase();
      const cloudCard = cloudCardMap.get(idKey);
      if (!cloudCard) {
        finalMap.set(idKey, localCard);
        createsToCommit.push(localCard);
      } else {
        const { winner, source } = pickMoreRecentCard(localCard, cloudCard);
        finalMap.set(idKey, winner);
        if (source === 'local') {
          updatesToCommit.push(winner);
        }
      }
    }
  }

  const allOps: Array<{ type: 'create' | 'update'; card: SrsCard }> = [
    ...createsToCommit.map((card) => ({ type: 'create' as const, card })),
    ...updatesToCommit.map((card) => ({ type: 'update' as const, card })),
  ];

  // Commit in chunks of 400 writes (well under Firestore 500 batch cap)
  for (let i = 0; i < allOps.length; i += 400) {
    const chunk = allOps.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const docId = toSafeWordKey(op.card.id);
      if (!docId) continue;
      const cardRef = doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId);
      if (op.type === 'create') {
        batch.set(cardRef, buildCreateCardPayload(op.card, uid));
        knownCloudIds.add(op.card.id.trim().toLowerCase());
      } else {
        batch.update(cardRef, {
          entry: sanitizeCardEntry(op.card.entry),
          personalNote: clampStr(op.card.personalNote, 1000),
          tags: normalizeTags(op.card.tags),
          easeFactor: clampNum(op.card.easeFactor, 1.0, 5.0, 2.5),
          intervalDays: clampNum(op.card.intervalDays, 0, 36500, 0),
          repetitions: clampInt(op.card.repetitions, 0, 10000, 0),
          lapses: clampInt(op.card.lapses, 0, 10000, 0),
          dueAt: clampNum(op.card.dueAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
          lastReviewedAt:
            typeof op.card.lastReviewedAt === 'number' && Number.isFinite(op.card.lastReviewedAt)
              ? Math.max(0, op.card.lastReviewedAt)
              : null,
          status: sanitizeStatus(op.card.status),
          updatedAt: serverTimestamp(),
        });
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, cardsPath);
    }
  }

  const mergedDeck = Array.from(finalMap.values()).sort((a, b) => b.createdAt - a.createdAt);
  return {
    mergedDeck,
    mergedStats: mergedStatsResult.merged,
    knownCloudIds,
  };
}

export function subscribeToCloudSync(
  uid: string,
  handlers: {
    onDeckSnapshot: (cards: SrsCard[], knownCloudIds: Set<string>) => void;
    onStatsSnapshot: (stats: StudyStats) => void;
    onError: (err: Error) => void;
  }
): () => void {
  const userPath = `${USERS_COLLECTION}/${uid}`;
  const cardsPath = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}`;

  const unsubUser = onSnapshot(
    doc(db, USERS_COLLECTION, uid),
    (snapshot) => {
      if (!snapshot.exists() || snapshot.metadata.hasPendingWrites) return;
      handlers.onStatsSnapshot(parseCloudStatsDoc(snapshot.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch (wrapped) {
        handlers.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const cardsQuery = query(
    collection(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION),
    where('ownerId', '==', uid),
    limit(MAX_CLOUD_CARDS)
  );

  const unsubCards = onSnapshot(
    cardsQuery,
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      const cards: SrsCard[] = [];
      const ids = new Set<string>();
      for (const d of snapshot.docs) {
        const parsed = parseCloudCardDoc(d.data() as Record<string, unknown>);
        if (parsed) {
          cards.push(parsed);
          ids.add(parsed.id.trim().toLowerCase());
        }
      }
      cards.sort((a, b) => b.createdAt - a.createdAt);
      handlers.onDeckSnapshot(cards, ids);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, cardsPath);
      } catch (wrapped) {
        handlers.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  return () => {
    unsubUser();
    unsubCards();
  };
}

const ensuredProfileUids = new Set<string>();

async function ensureUserProfileExists(uid: string): Promise<void> {
  if (ensuredProfileUids.has(uid)) return;
  const userRef = doc(db, USERS_COLLECTION, uid);
  const userPath = `${USERS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ownerId: uid,
        totalReviews: 0,
        streakDays: 0,
        lastStudyDate: '',
        todayReviewCount: 0,
        todayDate: getLocalDateString(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    ensuredProfileUids.add(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function cloudCreateCard(uid: string, card: SrsCard): Promise<void> {
  const docId = toSafeWordKey(card.id);
  if (!docId) return;
  await ensureUserProfileExists(uid);
  const path = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}/${docId}`;
  try {
    await setDoc(doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId), buildCreateCardPayload(card, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudCreateCardsBatch(uid: string, cards: SrsCard[]): Promise<void> {
  if (cards.length === 0) return;
  await ensureUserProfileExists(uid);
  const cardsPath = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}`;
  for (let i = 0; i < cards.length; i += 400) {
    const chunk = cards.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const card of chunk) {
      const docId = toSafeWordKey(card.id);
      if (!docId) continue;
      batch.set(
        doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId),
        buildCreateCardPayload(card, uid)
      );
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, cardsPath);
    }
  }
}

export async function cloudUpdateCardReview(uid: string, card: SrsCard): Promise<void> {
  const docId = toSafeWordKey(card.id);
  if (!docId) return;
  const path = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}/${docId}`;
  try {
    await updateDoc(doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId), {
      easeFactor: clampNum(card.easeFactor, 1.0, 5.0, 2.5),
      intervalDays: clampNum(card.intervalDays, 0, 36500, 0),
      repetitions: clampInt(card.repetitions, 0, 10000, 0),
      lapses: clampInt(card.lapses, 0, 10000, 0),
      dueAt: clampNum(card.dueAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
      lastReviewedAt:
        typeof card.lastReviewedAt === 'number' && Number.isFinite(card.lastReviewedAt)
          ? Math.max(0, card.lastReviewedAt)
          : null,
      status: sanitizeStatus(card.status),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateCardNote(
  uid: string,
  cardId: string,
  personalNote: string
): Promise<void> {
  const docId = toSafeWordKey(cardId);
  if (!docId) return;
  const path = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}/${docId}`;
  try {
    await updateDoc(doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId), {
      personalNote: clampStr(personalNote, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateCardEntry(
  uid: string,
  cardId: string,
  entry: DictionaryEntry
): Promise<void> {
  const docId = toSafeWordKey(cardId);
  if (!docId) return;
  const path = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}/${docId}`;
  try {
    await updateDoc(doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId), {
      entry: sanitizeCardEntry(entry),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudFullSyncCards(
  uid: string,
  cards: SrsCard[],
  knownCloudIds: Set<string>
): Promise<void> {
  if (cards.length === 0) return;
  const cardsPath = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}`;
  for (let i = 0; i < cards.length; i += 400) {
    const chunk = cards.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const card of chunk) {
      const docId = toSafeWordKey(card.id);
      if (!docId) continue;
      const ref = doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId);
      const idKey = card.id.trim().toLowerCase();
      if (knownCloudIds.has(idKey)) {
        batch.update(ref, {
          entry: sanitizeCardEntry(card.entry),
          personalNote: clampStr(card.personalNote, 1000),
          tags: normalizeTags(card.tags),
          easeFactor: clampNum(card.easeFactor, 1.0, 5.0, 2.5),
          intervalDays: clampNum(card.intervalDays, 0, 36500, 0),
          repetitions: clampInt(card.repetitions, 0, 10000, 0),
          lapses: clampInt(card.lapses, 0, 10000, 0),
          dueAt: clampNum(card.dueAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
          lastReviewedAt:
            typeof card.lastReviewedAt === 'number' && Number.isFinite(card.lastReviewedAt)
              ? Math.max(0, card.lastReviewedAt)
              : null,
          status: sanitizeStatus(card.status),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, buildCreateCardPayload(card, uid));
        knownCloudIds.add(idKey);
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, cardsPath);
    }
  }
}

export async function cloudDeleteCard(uid: string, cardId: string): Promise<void> {
  const docId = toSafeWordKey(cardId);
  if (!docId) return;
  const path = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudUpdateStudyStats(uid: string, stats: StudyStats): Promise<void> {
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, USERS_COLLECTION, uid), {
      totalReviews: clampInt(stats.totalReviews, 0, 1000000, 0),
      streakDays: clampInt(stats.streakDays, 0, 36500, 0),
      lastStudyDate: clampStr(stats.lastStudyDate ?? '', 16),
      todayReviewCount: clampInt(stats.todayReviewCount, 0, 10000, 0),
      todayDate: clampStr(stats.todayDate, 16) || getLocalDateString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateCardTags(
  uid: string,
  cardId: string,
  tags: string[]
): Promise<void> {
  const docId = toSafeWordKey(cardId);
  if (!docId) return;
  const path = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}/${docId}`;
  try {
    await updateDoc(doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId), {
      tags: normalizeTags(tags),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudBatchUpdateCardTags(
  uid: string,
  updates: Array<{ cardId: string; tags: string[] }>
): Promise<void> {
  if (updates.length === 0) return;
  const cardsPath = `${USERS_COLLECTION}/${uid}/${CARDS_SUBCOLLECTION}`;
  for (let i = 0; i < updates.length; i += 400) {
    const chunk = updates.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const item of chunk) {
      const docId = toSafeWordKey(item.cardId);
      if (!docId) continue;
      const ref = doc(db, USERS_COLLECTION, uid, CARDS_SUBCOLLECTION, docId);
      batch.update(ref, {
        tags: normalizeTags(item.tags),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, cardsPath);
    }
  }
}
