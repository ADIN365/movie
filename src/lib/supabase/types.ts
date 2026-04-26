// Database types matching supabase/migrations/0001_init.sql

export type ContentType = "movie" | "drama" | "variety" | "anime";
export type ProviderType = "flatrate" | "rent" | "buy" | "free";

export type Database = {
  public: {
    Tables: {
      contents: {
        Row: {
          id: string;
          type: ContentType;
          tmdb_id: number | null;
          kmdb_id: string | null;
          slug: string | null;
          title_ko: string | null;
          title_en: string | null;
          original_title: string | null;
          overview: string | null;
          ai_review: string | null;
          ai_review_generated_at: string | null;
          release_date: string | null;
          year: number | null;
          runtime: number | null;
          poster_url: string | null;
          backdrop_url: string | null;
          rating: number | null;
          vote_count: number | null;
          popularity: number | null;
          status: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          type: ContentType;
          tmdb_id?: number | null;
          kmdb_id?: string | null;
          slug?: string | null;
          title_ko?: string | null;
          title_en?: string | null;
          original_title?: string | null;
          overview?: string | null;
          ai_review?: string | null;
          ai_review_generated_at?: string | null;
          release_date?: string | null;
          year?: number | null;
          runtime?: number | null;
          poster_url?: string | null;
          backdrop_url?: string | null;
          rating?: number | null;
          vote_count?: number | null;
          popularity?: number | null;
          status?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          type?: ContentType;
          tmdb_id?: number | null;
          kmdb_id?: string | null;
          slug?: string | null;
          title_ko?: string | null;
          title_en?: string | null;
          original_title?: string | null;
          overview?: string | null;
          ai_review?: string | null;
          ai_review_generated_at?: string | null;
          release_date?: string | null;
          year?: number | null;
          runtime?: number | null;
          poster_url?: string | null;
          backdrop_url?: string | null;
          rating?: number | null;
          vote_count?: number | null;
          popularity?: number | null;
          status?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      people: {
        Row: {
          id: string;
          tmdb_id: number | null;
          slug: string | null;
          name_ko: string | null;
          name_en: string | null;
          profile_url: string | null;
          biography: string | null;
          ai_bio: string | null;
          birthday: string | null;
          place_of_birth: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tmdb_id?: number | null;
          slug?: string | null;
          name_ko?: string | null;
          name_en?: string | null;
          profile_url?: string | null;
          biography?: string | null;
          ai_bio?: string | null;
          birthday?: string | null;
          place_of_birth?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tmdb_id?: number | null;
          slug?: string | null;
          name_ko?: string | null;
          name_en?: string | null;
          profile_url?: string | null;
          biography?: string | null;
          ai_bio?: string | null;
          birthday?: string | null;
          place_of_birth?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      credits: {
        Row: {
          id: string;
          content_id: string;
          person_id: string;
          role: string | null;
          character: string | null;
          order: number | null;
        };
        Insert: {
          id?: string;
          content_id: string;
          person_id: string;
          role?: string | null;
          character?: string | null;
          order?: number | null;
        };
        Update: {
          id?: string;
          content_id?: string;
          person_id?: string;
          role?: string | null;
          character?: string | null;
          order?: number | null;
        };
        Relationships: [];
      };
      genres: {
        Row: {
          id: number;
          name_ko: string | null;
          name_en: string | null;
        };
        Insert: {
          id: number;
          name_ko?: string | null;
          name_en?: string | null;
        };
        Update: {
          id?: number;
          name_ko?: string | null;
          name_en?: string | null;
        };
        Relationships: [];
      };
      content_genres: {
        Row: {
          content_id: string;
          genre_id: number;
        };
        Insert: {
          content_id: string;
          genre_id: number;
        };
        Update: {
          content_id?: string;
          genre_id?: number;
        };
        Relationships: [];
      };
      watch_providers: {
        Row: {
          id: string;
          content_id: string;
          provider_name: string | null;
          provider_logo: string | null;
          link: string | null;
          provider_type: ProviderType | null;
          region: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          content_id: string;
          provider_name?: string | null;
          provider_logo?: string | null;
          link?: string | null;
          provider_type?: ProviderType | null;
          region?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          content_id?: string;
          provider_name?: string | null;
          provider_logo?: string | null;
          link?: string | null;
          provider_type?: ProviderType | null;
          region?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      trailers: {
        Row: {
          id: string;
          content_id: string;
          youtube_id: string | null;
          title: string | null;
          official: boolean | null;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          content_id: string;
          youtube_id?: string | null;
          title?: string | null;
          official?: boolean | null;
          published_at?: string | null;
        };
        Update: {
          id?: string;
          content_id?: string;
          youtube_id?: string | null;
          title?: string | null;
          official?: boolean | null;
          published_at?: string | null;
        };
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          slug: string | null;
          title: string | null;
          description: string | null;
          intro_text: string | null;
          type: string | null;
          cover_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug?: string | null;
          title?: string | null;
          description?: string | null;
          intro_text?: string | null;
          type?: string | null;
          cover_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string | null;
          title?: string | null;
          description?: string | null;
          intro_text?: string | null;
          type?: string | null;
          cover_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      collection_items: {
        Row: {
          collection_id: string;
          content_id: string;
          order: number | null;
        };
        Insert: {
          collection_id: string;
          content_id: string;
          order?: number | null;
        };
        Update: {
          collection_id?: string;
          content_id?: string;
          order?: number | null;
        };
        Relationships: [];
      };
      sync_logs: {
        Row: {
          id: string;
          job_name: string | null;
          status: string | null;
          items_processed: number | null;
          error: string | null;
          started_at: string | null;
          finished_at: string | null;
        };
        Insert: {
          id?: string;
          job_name?: string | null;
          status?: string | null;
          items_processed?: number | null;
          error?: string | null;
          started_at?: string | null;
          finished_at?: string | null;
        };
        Update: {
          id?: string;
          job_name?: string | null;
          status?: string | null;
          items_processed?: number | null;
          error?: string | null;
          started_at?: string | null;
          finished_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      content_type: ContentType;
      provider_type: ProviderType;
    };
    CompositeTypes: Record<string, never>;
  };
};

// Convenience row aliases (used elsewhere in app code)
export type Content = Database["public"]["Tables"]["contents"]["Row"];
export type Person = Database["public"]["Tables"]["people"]["Row"];
export type Credit = Database["public"]["Tables"]["credits"]["Row"];
export type Genre = Database["public"]["Tables"]["genres"]["Row"];
export type ContentGenre = Database["public"]["Tables"]["content_genres"]["Row"];
export type WatchProvider =
  Database["public"]["Tables"]["watch_providers"]["Row"];
export type Trailer = Database["public"]["Tables"]["trailers"]["Row"];
export type Collection = Database["public"]["Tables"]["collections"]["Row"];
export type CollectionItem =
  Database["public"]["Tables"]["collection_items"]["Row"];
export type SyncLog = Database["public"]["Tables"]["sync_logs"]["Row"];
