import React, { useEffect } from "react";
import { useCalendar, DayItem, MonthData } from "./useCalendar";
import "./InfiniteCalendar.scss";

export interface Task {
    id: string;
    completed: boolean;
    dateType: "single" | "range";
    date?: string;
    start?: string;
    end?: string;
}

interface Props {
    tasks?: Task[];
    onDateSelect?: (keys: string[]) => void;
    onTaskClick?: (task: Task) => void;
}

const InfiniteCalendar: React.FC<Props> = ({
    tasks = [],
    onDateSelect,
    onTaskClick,
}) => {
    const {
        containerRef,
        months,
        selectedKeys,
        handleMouseDown,
        handleMouseMove,
        handleClick,
        scrollToCurrentMonth,
    } = useCalendar();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Enter" && selectedKeys.length > 0) {
                onDateSelect?.(selectedKeys);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [selectedKeys, onDateSelect]);

    const getDayTasks = (dateKey: string) => {
        return tasks.filter((t) => {
            if (t.dateType === "single") return t.date === dateKey;
            if (t.dateType === "range")
                return (
                    !!t.start &&
                    !!t.end &&
                    dateKey >= t.start &&
                    dateKey <= t.end
                );
            return false;
        });
    };

    return (
        <div className="calendar-wrapper">
            {/* 回到当前月按钮 */}
            <button className="today-btn" onClick={scrollToCurrentMonth}>
                回到当前月
            </button>

            <div className="calendar-container" ref={containerRef}>
                {months.map((month: MonthData, idx: number) => (
                    <div
                        key={`${month.year}-${month.month}-${idx}`}
                        className="month-card"
                    >
                        <div className="month-title">
                            {month.year}年{month.month + 1}月
                        </div>

                        <div className="week-header">
                            {["日", "一", "二", "三", "四", "五", "六"].map(
                                (w) => (
                                    <div key={w} className="week-text">
                                        {w}
                                    </div>
                                ),
                            )}
                        </div>

                        <div className="days-grid">
                            {month.days.map(
                                (day: DayItem | null, di: number) => {
                                    if (!day)
                                        return (
                                            <div
                                                key={`empty-${di}`}
                                                className="day-empty"
                                            />
                                        );
                                    const selected = selectedKeys.includes(
                                        day.dateKey,
                                    );
                                    const dayTasks = getDayTasks(day.dateKey);

                                    return (
                                        <div
                                            key={`day-${di}`}
                                            className={`day-cell ${selected ? "selected" : ""} ${day.isToday ? "today" : ""}`}
                                            onMouseDown={(e) =>
                                                handleMouseDown(day, e)
                                            }
                                            onMouseMove={() =>
                                                handleMouseMove(day)
                                            }
                                            onClick={(e) => handleClick(day, e)}
                                        >
                                            <div className="day-number">
                                                {day.day}
                                            </div>
                                            <div className="task-bar-list">
                                                {dayTasks
                                                    .slice(0, 4)
                                                    .map((t) => (
                                                        <div
                                                            key={t.id}
                                                            className={`task-bar ${t.completed ? "completed" : ""}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onTaskClick?.(
                                                                    t,
                                                                );
                                                            }}
                                                        />
                                                    ))}
                                                {dayTasks.length > 4 && (
                                                    <div className="task-more">
                                                        ...
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                },
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default InfiniteCalendar;
