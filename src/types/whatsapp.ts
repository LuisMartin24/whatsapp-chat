export interface Message {
  id: number;
  wa_message_id: string;
  from_number: string;
  message_content: string;
  message_type: string;
  timestamp: string;
  is_incoming: boolean;
}

export interface Conversation {
  phone: string;
  message_count: number;
  last_message_time: string;
  last_message: string;
}

export interface Stats {
  total_messages: number;
  today_messages: number;
  messages_by_type: Record<string, number>;
  last_message: {
    content: string;
    timestamp: string;
    from: string;
  };
}