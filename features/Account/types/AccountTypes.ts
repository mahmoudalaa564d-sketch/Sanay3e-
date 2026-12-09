export interface Account {
  fullName: string;
  phoneNumber: string;
  role: string;
}

export interface UpdateAccountRequest {
  fullName: string;
}

export interface RequestPhoneChange {
  newPhoneNumber: string;
}

export interface VerifyPhoneChange {
  code: string;
}