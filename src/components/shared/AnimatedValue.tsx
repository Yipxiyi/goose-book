"use client";

import { useMemo } from "react";

type AnimatedValueProps = {
  value: number | string;
  className?: string;
  ariaLabel?: string;
};

type AnimatedNumberProps = {
  value: number;
  locale: string;
  options?: Intl.NumberFormatOptions;
  suffix?: string;
  className?: string;
  ariaLabel?: string;
};

export function AnimatedValue({
  value,
  className = "",
  ariaLabel,
}: AnimatedValueProps) {
  const text = String(value);
  const characters = useMemo(() => Array.from(text), [text]);

  return (
    <span
      className={`gb-animated-value ${className}`.trim()}
      aria-label={ariaLabel ?? text}
    >
      {characters.map((character, index) => (
        <span
          key={`${text}-${index}-${character}`}
          aria-hidden="true"
          className="gb-animated-char"
          style={{ animationDelay: `${Math.min(index * 18, 144)}ms` }}
        >
          {character}
        </span>
      ))}
    </span>
  );
}

export function AnimatedNumber({
  value,
  locale,
  options,
  suffix = "",
  className,
  ariaLabel,
}: AnimatedNumberProps) {
  const formatted = useMemo(
    () => `${new Intl.NumberFormat(locale, options).format(value)}${suffix}`,
    [locale, options, suffix, value]
  );

  return (
    <AnimatedValue
      value={formatted}
      className={className}
      ariaLabel={ariaLabel ?? formatted}
    />
  );
}
