export interface CreateWishlistDto {
  email: string;
}

export interface WishlistResponseDto {
  _id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}
