export function rollOne(sides: number): number {
    return Math.floor(Math.random() * sides) + 1;
}

export function rollMany(count: number, sides: number): number[] {
    const results: number[] = [];
    for (let i = 0; i < count; i++) {
        results.push(rollOne(sides));
    }
    return results;
}