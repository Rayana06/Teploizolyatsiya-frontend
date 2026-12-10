export function encoders(): Promise<{
  text(description: string): Promise<number[]>;
  image(source: Blob | string): Promise<number[]>;
}>;
export function cosine(a: number[], b: number[]): number;
