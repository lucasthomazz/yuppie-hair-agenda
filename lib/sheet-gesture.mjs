export function dismissSheetGesture(deltaX, deltaY, elapsedMs) {
    if (deltaY <= 0 || deltaY <= Math.abs(deltaX) * 1.2) return false;
    return deltaY >= 80 || (deltaY >= 28 && deltaY / Math.max(1, elapsedMs) >= 0.65);
}
