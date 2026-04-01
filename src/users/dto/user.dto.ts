// User DTOs
export interface UpdateUserDTO {
  fullname?: string;
  email?: string;
  mobile?: string;
  gender?: "male" | "female" | "other";
  dateOfBirth?: Date | string; // Can be string from HTTP or Date from code
  timeOfBirth?: string;
  birthLocation?: string;
  birthTimezoneId?: string;
  birthCoordinates?: {
    latitude?: number;
    longitude?: number;
  };
}
