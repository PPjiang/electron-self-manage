import { useCallback, useEffect, useRef, useState } from "react";

export interface DayItem {
    year: number;
    month: number;
    day: number;
    dateKey: string;
    isToday?: boolean;
}

export interface MonthData {
    year: number;
    month: number;
    days: (DayItem | null)[];
}

const formatDateKey = (y: number, m: number, d: number): string => {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

const generateMonth = (
    year: number,
    month: number,
    todayKey?: string,
): MonthData => {
    const firstDay = new Date(year, month, 1);
    const firstWeekDay = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: (DayItem | null)[] = [];

    for (let i = 0; i < firstWeekDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) {
        const dateKey = formatDateKey(year, month, i);
        days.push({
            year,
            month,
            day: i,
            dateKey,
            isToday: dateKey === todayKey,
        });
    }

    return { year, month, days };
};

const getRangeKeys = (
    days: DayItem[],
    start: string,
    end: string,
): string[] => {
    const list = days.map((d) => d.dateKey);
    const i1 = list.indexOf(start);
    const i2 = list.indexOf(end);
    if (i1 === -1 || i2 === -1) return [];
    const min = Math.min(i1, i2);
    const max = Math.max(i1, i2);
    return list.slice(min, max + 1);
};

export const useCalendar = () => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const currentDay = today.getDate();
    const todayKey = formatDateKey(currentYear, currentMonth, currentDay);

    const containerRef = useRef<HTMLDivElement>(null);
    const isLoading = useRef(false);
    const isDragging = useRef(false);
    const dragStart = useRef<string | null>(null);
    const lastScrollHeight = useRef(0);

    const [months, setMonths] = useState<MonthData[]>([]);
    const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
    const allDays = useRef<DayItem[]>([]);

    // 初始化
    useEffect(() => {
        const list: MonthData[] = [];
        [-2, -1, 0, 1, 2].forEach((offset) => {
            let y = currentYear;
            let m = currentMonth + offset;
            if (m < 0) {
                y--;
                m = 11;
            }
            if (m > 11) {
                y++;
                m = 0;
            }
            list.push(generateMonth(y, m, todayKey));
        });
        setMonths(list);

        setTimeout(() => {
            const el = containerRef.current;
            if (el) {
                lastScrollHeight.current = el.scrollHeight;
                el.scrollTop = el.scrollHeight / 2 - el.clientHeight / 2;
            }
        }, 0);
    }, [currentYear, currentMonth, todayKey]);

    // 收集所有日期
    useEffect(() => {
        const arr: DayItem[] = [];
        months.forEach((m) => m.days.forEach((day) => day && arr.push(day)));
        allDays.current = arr;
    }, [months]);

    // 顶部加载
    const loadTopMonth = useCallback(() => {
        if (isLoading.current) return;
        isLoading.current = true;
        const el = containerRef.current;
        const prevScrollHeight = el?.scrollHeight || 0;

        setMonths((prev) => {
            const first = prev[0];
            let y = first.year;
            let m = first.month - 1;
            if (m < 0) {
                y--;
                m = 11;
            }
            return [generateMonth(y, m, todayKey), ...prev];
        });

        setTimeout(() => {
            if (el) {
                const newHeight = el.scrollHeight;
                el.scrollTop += newHeight - prevScrollHeight;
            }
            isLoading.current = false;
        }, 0);
    }, [todayKey]);

    // 底部加载
    const loadBottomMonth = useCallback(() => {
        if (isLoading.current) return;
        isLoading.current = true;

        setMonths((prev) => {
            const last = prev[prev.length - 1];
            let y = last.year;
            let m = last.month + 1;
            if (m > 11) {
                y++;
                m = 0;
            }
            return [...prev, generateMonth(y, m, todayKey)];
        });

        setTimeout(() => {
            isLoading.current = false;
        }, 200);
    }, [todayKey]);

    // 滚动监听
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const onScroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = el;
            if (scrollTop < 120) loadTopMonth();
            if (scrollTop + clientHeight > scrollHeight - 120)
                loadBottomMonth();
        };
        el.addEventListener("scroll", onScroll);
        return () => el.removeEventListener("scroll", onScroll);
    }, [loadTopMonth, loadBottomMonth]);

    // 鼠标事件
    const handleMouseDown = useCallback((day: DayItem, e: React.MouseEvent) => {
        if (e.ctrlKey) return;
        isDragging.current = true;
        dragStart.current = day.dateKey;
        setSelectedKeys([day.dateKey]);
    }, []);

    const handleMouseMove = useCallback((day?: DayItem) => {
        if (!isDragging.current || !dragStart.current || !day) return;
        const range = getRangeKeys(
            allDays.current,
            dragStart.current,
            day.dateKey,
        );
        setSelectedKeys(range);
    }, []);

    const handleMouseUp = useCallback(() => {
        isDragging.current = false;
        dragStart.current = null;
    }, []);

    useEffect(() => {
        window.addEventListener("mouseup", handleMouseUp);
        return () => window.removeEventListener("mouseup", handleMouseUp);
    }, [handleMouseUp]);

    // 点击
    const handleClick = useCallback((day: DayItem, e: React.MouseEvent) => {
        if (isDragging.current) return;
        const key = day.dateKey;
        if (e.ctrlKey) {
            setSelectedKeys((prev) =>
                prev.includes(key)
                    ? prev.filter((k) => k !== key)
                    : [...prev, key],
            );
        } else {
            setSelectedKeys([key]);
        }
        dragStart.current = key;
    }, []);

    // 平滑回到当前月
    const scrollToCurrentMonth = useCallback(() => {
        const el = containerRef.current;
        if (!el) return;

        const targetTop = el.scrollHeight / 2 - el.clientHeight / 2;
        el.scrollTo({ top: targetTop, behavior: "smooth" });
    }, []);

    return {
        containerRef,
        months,
        selectedKeys,
        handleMouseDown,
        handleMouseMove,
        handleClick,
        scrollToCurrentMonth,
    };
};
