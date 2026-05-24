import { useEffect, useState } from 'react';

export default function AnimatedCounter({ value, duration = 1.5 }: { value: number; duration?: number }) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        let start = 0;
        const end = value;
        const range = end - start;
        if (range === 0) {
            setDisplayValue(value);
            return;
        }
        const stepTime = Math.abs(Math.floor((duration * 1000) / range));
        if (stepTime < 5) {
            setDisplayValue(value);
            return;
        }
        const timer = setInterval(() => {
            start += 1;
            setDisplayValue(start);
            if (start >= end) clearInterval(timer);
        }, stepTime);
        return () => clearInterval(timer);
    }, [value, duration]);

    return <span className="tabular-nums">{displayValue}</span>;
}