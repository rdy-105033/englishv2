import type { CardStatus, DictionaryEntry, ReviewRating, SrsCard, StudyStats } from '../types/vocabulary';

const MINUTE_MS = 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function getLocalDateString(timestamp = Date.now()): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSrsCardFromEntry(
  entry: DictionaryEntry,
  personalNote = '',
  now = Date.now(),
  tags: string[] = []
): SrsCard {
  return {
    id: entry.word.trim().toLowerCase(),
    entry,
    personalNote,
    tags,
    createdAt: now,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueAt: now,
    lastReviewedAt: null,
    status: 'new',
  };
}

export function applySm2Review(
  card: SrsCard,
  rating: ReviewRating,
  now = Date.now()
): SrsCard {
  let easeFactor = card.easeFactor;
  let intervalDays = card.intervalDays;
  let repetitions = card.repetitions;
  let lapses = card.lapses;
  let dueAt = now;
  let status: CardStatus = card.status;

  if (rating === 1) {
    // Again: reset repetition streak, schedule short in-session re-check
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    dueAt = now + 1 * MINUTE_MS;
    status = 'learning';
  } else if (rating === 2) {
    // Hard
    if (repetitions === 0) {
      intervalDays = 1;
      repetitions = 1;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
      repetitions += 1;
    }
    easeFactor = Math.max(1.3, Number((easeFactor - 0.15).toFixed(2)));
    dueAt = now + intervalDays * DAY_MS;
    status = intervalDays >= 21 ? 'mastered' : 'review';
  } else if (rating === 3) {
    // Good
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
    dueAt = now + intervalDays * DAY_MS;
    status = intervalDays >= 21 ? 'mastered' : 'review';
  } else {
    // Easy
    if (repetitions === 0) {
      intervalDays = 4;
    } else if (repetitions === 1) {
      intervalDays = 8;
    } else {
      intervalDays = Math.max(2, Math.round(intervalDays * easeFactor * 1.3));
    }
    repetitions += 1;
    easeFactor = Math.min(2.8, Number((easeFactor + 0.15).toFixed(2)));
    dueAt = now + intervalDays * DAY_MS;
    status = intervalDays >= 21 ? 'mastered' : 'review';
  }

  return {
    ...card,
    easeFactor,
    intervalDays,
    repetitions,
    lapses,
    dueAt,
    lastReviewedAt: now,
    status,
  };
}

export function formatIntervalLabel(intervalDays: number, isShortRetry = false): string {
  if (isShortRetry || intervalDays === 0) {
    return '1 分鐘後';
  }
  if (intervalDays === 1) {
    return '1 天後';
  }
  if (intervalDays < 30) {
    return `${intervalDays} 天後`;
  }
  const months = Math.round(intervalDays / 30);
  return `${months} 個月後`;
}

export function previewRatingIntervals(card: SrsCard): Record<ReviewRating, string> {
  const ratings: ReviewRating[] = [1, 2, 3, 4];
  const result = {} as Record<ReviewRating, string>;
  for (const r of ratings) {
    const next = applySm2Review(card, r, 0);
    result[r] = formatIntervalLabel(next.intervalDays, r === 1);
  }
  return result;
}

export function isCardDue(card: SrsCard, now = Date.now()): boolean {
  return card.dueAt <= now;
}

export function getStatusLabelZh(status: CardStatus): string {
  switch (status) {
    case 'new':
      return '新單字';
    case 'learning':
      return '加強記憶';
    case 'review':
      return '複習中';
    case 'mastered':
      return '已熟記';
  }
}

export function formatDueRelative(dueAt: number, now = Date.now()): string {
  const diff = dueAt - now;
  if (diff <= 0) {
    return '現在到期';
  }
  if (diff < 60 * MINUTE_MS) {
    const mins = Math.max(1, Math.round(diff / MINUTE_MS));
    return `${mins} 分鐘後`;
  }
  if (diff < DAY_MS) {
    const hours = Math.max(1, Math.round(diff / (60 * MINUTE_MS)));
    return `${hours} 小時後`;
  }
  const days = Math.round(diff / DAY_MS);
  return `${days} 天後`;
}

export interface ForecastDay {
  dateLabel: string;
  dayName: string;
  count: number;
  isToday: boolean;
}

export function get7DayForecast(cards: SrsCard[], now = Date.now()): ForecastDay[] {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  const days: ForecastDay[] = [];
  for (let i = 0; i < 7; i++) {
    const dayStart = todayMs + i * DAY_MS;
    const dayEnd = dayStart + DAY_MS;
    const d = new Date(dayStart);
    const count = cards.filter((card) => {
      if (i === 0) {
        return card.dueAt < dayEnd;
      }
      return card.dueAt >= dayStart && card.dueAt < dayEnd;
    }).length;

    days.push({
      dateLabel: `${d.getMonth() + 1}/${d.getDate()}`,
      dayName: i === 0 ? '今天' : `週${weekdays[d.getDay()]}`,
      count,
      isToday: i === 0,
    });
  }
  return days;
}

export function updateStudyStatsOnReview(stats: StudyStats, now = Date.now()): StudyStats {
  const today = getLocalDateString(now);
  const yesterday = getLocalDateString(now - DAY_MS);

  let streakDays = stats.streakDays;
  if (stats.lastStudyDate === today) {
    streakDays = Math.max(1, streakDays);
  } else if (stats.lastStudyDate === yesterday) {
    streakDays += 1;
  } else {
    streakDays = 1;
  }

  const todayReviewCount = stats.todayDate === today ? stats.todayReviewCount + 1 : 1;

  return {
    totalReviews: stats.totalReviews + 1,
    streakDays,
    lastStudyDate: today,
    todayReviewCount,
    todayDate: today,
  };
}
