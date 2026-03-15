// User DTOs
export interface UpdateUserDTO {
  fullname?: string;
  email?: string;
  mobile?: string;
  gender?: "male" | "female" | "other";
  dateOfBirth?: Date;
  timeOfBirth?: string;
  birthLocation?: string;
}
