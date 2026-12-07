import type { Metadata } from "next";
import { PetDashboard } from "@/components/pets/pet-dashboard";

export const metadata: Metadata = {
    title: "宠物养成",
};

export default function PetsPage() {
    return <PetDashboard />;
}
