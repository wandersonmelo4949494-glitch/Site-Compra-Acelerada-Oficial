export interface NoticeDimensions {
  width: number;
  messageWidth: number;
  leadWidth: number;
  desktop: boolean;
  tablet?: boolean;
}

/** Separate mobile timelines share measured geometry, not loop resets. */
export function noticeFrame(seconds: number, dimensions: NoticeDimensions, bikeSeconds = seconds) {
  const { width, messageWidth, leadWidth } = dimensions;
  const desktop = dimensions.desktop || dimensions.tablet === true;
  const start = width + 12;
  if (desktop && messageWidth <= width - 32) {
    const target = (width - messageWidth) / 2 - leadWidth;
    const progress = Math.min(Math.max(seconds / 3.2, 0), 1);
    const ease = progress * progress * (3 - 2 * progress);
    const groupX = start + (target - start) * ease;
    const exit = Math.min(Math.max((seconds - 3.2) / 1.8, 0), 1);
    const bikeOffset = -(target + leadWidth + 12) * exit * exit;
    return { groupX, bikeOffset, bikeX: groupX + bikeOffset, done: exit === 1, bikeHidden: false };
  }
  if (!desktop) {
    const bikeSpeed = 84;
    const textSpeed = 66;
    const ramp = 0.7;
    const rampDistance = bikeSpeed * ramp / 2;
    const exitAt = ramp / 2 + (start - 8) / bikeSpeed;
    const distance = (time: number) => time < ramp
      ? bikeSpeed * time * time / (2 * ramp)
      : time < exitAt
        ? rampDistance + bikeSpeed * (time - ramp)
        : start - 8 + textSpeed * (time - exitAt);

    // Continuous repetition: the next pass enters from the right once ~70% of
    // the previous phrase has passed the left edge, with a minimum visual gap.
    const textDistance = distance(Math.max(seconds, 0));
    const spacing = Math.max(width - 0.3 * messageWidth, 48);
    const period = messageWidth + spacing;
    const messageX = start + leadWidth - textDistance;
    const lap = messageX + messageWidth < 0 ? Math.ceil((-messageWidth - messageX) / period) : 0;
    const groupX = messageX + lap * period - leadWidth;
    const repeatX = groupX + leadWidth + period;

    // The bike makes one trip; text wrapping never changes its position or clock.
    const bikeTime = Math.max(bikeSeconds, 0);
    const exitProgress = Math.min(Math.max((bikeTime - exitAt) / 0.8, 0), 1);
    const bikeX = start - distance(bikeTime) - (160 + width * 0.25) * exitProgress * exitProgress;
    return { groupX, bikeOffset: bikeX - groupX, bikeX, done: false, bikeHidden: exitProgress === 1 || lap > 0, repeatX };
  }
  // Preserve the existing desktop overflow-message path unchanged.
  // Mobile/tablet: the bike enters a bit faster with smooth acceleration,
  // exits at the left corner like on desktop, and the text keeps scrolling
  // at an intermediate speed. The next pass starts when ~77.5% of the
  // phrase has passed, never close enough to overlap the previous tail.
  const bikeSpeed = 84;
  const textSpeed = 66;
  const ramp = 0.7;
  const exitDuration = 0.8;
  const full = start + leadWidth + messageWidth + 12;
  const trigger = Math.max(
    Math.min(0.775 * full, full - width - 64),
    start + leadWidth + 16
  );
  const rampDistance = bikeSpeed * ramp / 2;
  const exitAt = ramp / 2 + (start - 8) / bikeSpeed;
  const duration = exitAt + Math.max(trigger - (start - 8), 0) / textSpeed;
  const time = Math.max(seconds, 0) % duration;
  let traveled: number;
  if (time < ramp) traveled = bikeSpeed * time * time / (2 * ramp);
  else if (time < exitAt) traveled = rampDistance + bikeSpeed * (time - ramp);
  else traveled = start - 8 + textSpeed * (time - exitAt);
  const groupX = start - traveled;
  const exitProgress = Math.min(Math.max((time - exitAt) / exitDuration, 0), 1);
  const bikeOffset = -(160 + width * 0.25) * exitProgress * exitProgress;
  return { groupX, bikeOffset, bikeX: groupX + bikeOffset, done: false, bikeHidden: exitProgress === 1 };
}

/** SVG y increases downward: leftward rolling means negative rotation. */
export const wheelDegrees = (displacement: number, radius: number) =>
  displacement / radius * 180 / Math.PI;