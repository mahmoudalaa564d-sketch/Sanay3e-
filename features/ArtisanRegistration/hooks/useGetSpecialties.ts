import { useQuery } from "@tanstack/react-query";
import { ArtisanRegisterService } from "../api/ArtisanRefisterService";
const SpecialtyService = new ArtisanRegisterService();

export  const useSpecialties = () => {
  return useQuery({
    queryKey: ["specialties"],
    queryFn: SpecialtyService.GetSpecialties,
  });
};