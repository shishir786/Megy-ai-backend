// User DTOs
export interface UpdateUserDTO {
  firstName?: string;
  lastName?: string;
  email?: string;
  mobile?: string;
  gender?: "male" | "female" | "other";
  dateOfBirth?: Date;
  timeOfBirth?: string;
  birthLocation?: string;
}
