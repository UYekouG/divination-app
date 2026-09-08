function dateToDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayDateString() {
  return dateToDateString(new Date());
}

export function localDateStringFromISO(iso: string) {
  return dateToDateString(new Date(iso));
}

export type MonthCell = {
  date: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
};

// 生成日历网格：固定 6 行 x 7 列，前后用相邻月份的日期补齐
export function getMonthGrid(year: number, month: number): MonthCell[] {
  const today = todayDateString();
  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startWeekday);

  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    const dateStr = dateToDateString(d);
    return {
      date: dateStr,
      day: d.getDate(),
      inCurrentMonth: d.getMonth() === month,
      isToday: dateStr === today,
    };
  });
}
