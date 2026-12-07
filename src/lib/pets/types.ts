export interface PetRecord {
    id: string;
    name: string;
    species: string;
    points: number;
    maxPoints: number;
    createdAt: string;
}

export interface PetPointLogRecord {
    id: string;
    petId: string;
    delta: number;
    reason: string;
    category: string | null;
    requestId: string;
    createdAt: string;
}
