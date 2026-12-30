let counter = 0;

export function nextCounter(): number {
  counter += 1;
  return counter;
}

export function uniqueSuffix(): string {
  const index = nextCounter();
  return `${Date.now()}-${index}-${Math.floor(Math.random() * 1000)}`;
}
