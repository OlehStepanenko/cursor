export type User = {
  id: string;
  name: {
    first: string;
    last: string;
  };
  email: string;
  phone: string;
  location: {
    city: string;
    state: string;
    country: string;
  };
  picture: {
    large: string;
    medium: string;
    thumbnail: string;
  };
  messages?: UserMessage[];
};

export type UsersResponse = {
  results: User[];
};

export type UserMessage = {
  id: string;
  content: string;
  createdAt: string;
  senderName?: string | null;
  senderEmail?: string | null;
};
