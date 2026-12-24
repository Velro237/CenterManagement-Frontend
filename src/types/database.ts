
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "absence_alerts": {
                  Row: {
                    "absences": number,"centre_id": string,"closed_at": string | null,"closed_by": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"note": string | null,"status": string,"student_id": string,"student_membership_id": string,"threshold": number,"updated_at": string,"window_days": number
                  }
                  ComputedFields: never
                  Insert: {
                    "absences": number,"centre_id": string,"closed_at"?: string | null,"closed_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"note"?: string | null,"status"?: string,"student_id": string,"student_membership_id": string,"threshold": number,"updated_at"?: string,"window_days": number
                  }
                  Update: {
                    "absences"?: number,"centre_id"?: string,"closed_at"?: string | null,"closed_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"note"?: string | null,"status"?: string,"student_id"?: string,"student_membership_id"?: string,"threshold"?: number,"updated_at"?: string,"window_days"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "absence_alerts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "absence_alerts_closed_by_fkey"
      columns: ["closed_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "absence_alerts_closed_by_fkey"
      columns: ["closed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "absence_alerts_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "absence_alerts_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "absence_alerts_student_membership_id_fkey"
      columns: ["student_membership_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    }
                  ]
                },"activity_log": {
                  Row: {
                    "centre_id": string | null,"created_at": string,"day": string,"id": number,"kind": string,"points": number,"profile_id": string,"ref": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"created_at"?: string,"day"?: string,"id"?: never,"kind": string,"points": number,"profile_id": string,"ref"?: string | null
                  }
                  Update: {
                    "centre_id"?: string | null,"created_at"?: string,"day"?: string,"id"?: never,"kind"?: string,"points"?: number,"profile_id"?: string,"ref"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_log_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_log_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "activity_log_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_usage": {
                  Row: {
                    "centre_id": string | null,"completion_tokens": number,"cost_usd": number,"created_at": string,"feature": string,"id": number,"model": string | null,"prompt_tokens": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"completion_tokens"?: number,"cost_usd"?: number,"created_at"?: string,"feature": string,"id"?: never,"model"?: string | null,"prompt_tokens"?: number,"user_id"?: string | null
                  }
                  Update: {
                    "centre_id"?: string | null,"completion_tokens"?: number,"cost_usd"?: number,"created_at"?: string,"feature"?: string,"id"?: never,"model"?: string | null,"prompt_tokens"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"announcements": {
                  Row: {
                    "audience": string,"body": string,"centre_id": string,"class_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"published_at": string,"target_profile_id": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience"?: string,"body": string,"centre_id": string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"published_at"?: string,"target_profile_id"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "audience"?: string,"body"?: string,"centre_id"?: string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"published_at"?: string,"target_profile_id"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcements_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcements_target_profile_id_fkey"
      columns: ["target_profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "announcements_target_profile_id_fkey"
      columns: ["target_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"app_passes": {
                  Row: {
                    "activated_at": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"expires_at": string | null,"id": string,"level_id": string,"payment_id": string | null,"price": number,"status": Database["public"]['Enums']["pass_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activated_at"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"expires_at"?: string | null,"id"?: string,"level_id": string,"payment_id"?: string | null,"price": number,"status"?: Database["public"]['Enums']["pass_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "activated_at"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"expires_at"?: string | null,"id"?: string,"level_id"?: string,"payment_id"?: string | null,"price"?: number,"status"?: Database["public"]['Enums']["pass_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "app_passes_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "app_passes_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "app_passes_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "app_passes_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "app_passes_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"assessment_outcomes": {
                  Row: {
                    "at_risk": boolean,"at_risk_at": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"decided_at": string | null,"decided_by": string | null,"decision": string,"deleted_at": string | null,"enrolment_id": string,"final_pct": number | null,"id": string,"mid_pct": number | null,"modules": NonNullable<Json>,"next_enrolment_id": string | null,"result": string | null,"result_at": string | null,"retakes": number,"running_pct": number | null,"total_pct": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at_risk"?: boolean,"at_risk_at"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"decision"?: string,"deleted_at"?: string | null,"enrolment_id": string,"final_pct"?: number | null,"id"?: string,"mid_pct"?: number | null,"modules"?: NonNullable<Json>,"next_enrolment_id"?: string | null,"result"?: string | null,"result_at"?: string | null,"retakes"?: number,"running_pct"?: number | null,"total_pct"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "at_risk"?: boolean,"at_risk_at"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"decision"?: string,"deleted_at"?: string | null,"enrolment_id"?: string,"final_pct"?: number | null,"id"?: string,"mid_pct"?: number | null,"modules"?: NonNullable<Json>,"next_enrolment_id"?: string | null,"result"?: string | null,"result_at"?: string | null,"retakes"?: number,"running_pct"?: number | null,"total_pct"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessment_outcomes_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessment_outcomes_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "assessment_outcomes_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessment_outcomes_enrolment_id_fkey"
      columns: ["enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessment_outcomes_next_enrolment_id_fkey"
      columns: ["next_enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    }
                  ]
                },"assessment_plans": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"items": NonNullable<Json>,"lessons": number | null,"level_id": string,"max_retakes": number,"module_min_pct": number | null,"pass_mark": number,"retake_rule": string,"template": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"items"?: NonNullable<Json>,"lessons"?: number | null,"level_id": string,"max_retakes"?: number,"module_min_pct"?: number | null,"pass_mark"?: number,"retake_rule"?: string,"template": string,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"items"?: NonNullable<Json>,"lessons"?: number | null,"level_id"?: string,"max_retakes"?: number,"module_min_pct"?: number | null,"pass_mark"?: number,"retake_rule"?: string,"template"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessment_plans_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessment_plans_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"assignment_exercises": {
                  Row: {
                    "assignment_id": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"exercise_id": string,"id": string,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exercise_id": string,"id"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "assignment_id"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exercise_id"?: string,"id"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignment_exercises_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignment_exercises_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignment_exercises_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "textbook_exercises"
      referencedColumns: ["id"]
    }
                  ]
                },"assignments": {
                  Row: {
                    "attempts_allowed": number,"centre_id": string,"class_id": string,"content_item_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"due_at": string | null,"id": string,"instructions": string | null,"late_policy": string,"max_score": number,"textbook_lesson_id": string | null,"title": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts_allowed"?: number,"centre_id": string,"class_id": string,"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_at"?: string | null,"id"?: string,"instructions"?: string | null,"late_policy"?: string,"max_score"?: number,"textbook_lesson_id"?: string | null,"title": string,"type"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts_allowed"?: number,"centre_id"?: string,"class_id"?: string,"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_at"?: string | null,"id"?: string,"instructions"?: string | null,"late_policy"?: string,"max_score"?: number,"textbook_lesson_id"?: string | null,"title"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignments_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_content_item_id_fkey"
      columns: ["content_item_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_content_item_id_fkey"
      columns: ["content_item_id"]
isOneToOne: false
      referencedRelation: "learning_content"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_textbook_lesson_id_fkey"
      columns: ["textbook_lesson_id"]
isOneToOne: false
      referencedRelation: "textbook_lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"note": string | null,"session_id": string,"status": Database["public"]['Enums']["attendance_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"note"?: string | null,"session_id": string,"status": Database["public"]['Enums']["attendance_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"note"?: string | null,"session_id"?: string,"status"?: Database["public"]['Enums']["attendance_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "attendance_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance_drafts": {
                  Row: {
                    "centre_id": string,"changes": number | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"reviewed_at": string | null,"reviewed_by": string | null,"rows": NonNullable<Json>,"session_id": string,"status": string,"submitted_by": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"changes"?: number | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rows": NonNullable<Json>,"session_id": string,"status"?: string,"submitted_by": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"changes"?: number | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rows"?: NonNullable<Json>,"session_id"?: string,"status"?: string,"submitted_by"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_drafts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_drafts_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "attendance_drafts_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_drafts_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_drafts_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "attendance_drafts_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"at": string,"before": Json | null,"centre_id": string | null,"id": number,"ip": string | null,"reason": string | null,"record_id": string | null,"table_name": string | null,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"centre_id"?: string | null,"id"?: never,"ip"?: string | null,"reason"?: string | null,"record_id"?: string | null,"table_name"?: string | null,"user_agent"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"centre_id"?: string | null,"id"?: never,"ip"?: string | null,"reason"?: string | null,"record_id"?: string | null,"table_name"?: string | null,"user_agent"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"book_media": {
                  Row: {
                    "book_id": string,"code": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"duration_s": number | null,"id": string,"kind": string,"page_no": number | null,"storage_path": string,"title": string | null,"transcript": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"code"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_s"?: number | null,"id"?: string,"kind"?: string,"page_no"?: number | null,"storage_path": string,"title"?: string | null,"transcript"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "book_id"?: string,"code"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_s"?: number | null,"id"?: string,"kind"?: string,"page_no"?: number | null,"storage_path"?: string,"title"?: string | null,"transcript"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "book_media_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    }
                  ]
                },"book_pages": {
                  Row: {
                    "body": NonNullable<Json>,"book_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"label": string | null,"page_no": number,"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: NonNullable<Json>,"book_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"label"?: string | null,"page_no": number,"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"book_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"label"?: string | null,"page_no"?: number,"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "book_pages_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    }
                  ]
                },"books": {
                  Row: {
                    "cover_path": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string | null,"edition": string | null,"id": string,"isbn": string | null,"language": string,"lesson_count": number | null,"level_key": string,"publisher": string | null,"scheme": string,"status": string,"subtitle": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"edition"?: string | null,"id"?: string,"isbn"?: string | null,"language": string,"lesson_count"?: number | null,"level_key": string,"publisher"?: string | null,"scheme"?: string,"status"?: string,"subtitle"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"edition"?: string | null,"id"?: string,"isbn"?: string | null,"language"?: string,"lesson_count"?: number | null,"level_key"?: string,"publisher"?: string | null,"scheme"?: string,"status"?: string,"subtitle"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "books_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "books_scheme_fkey"
      columns: ["scheme"]
isOneToOne: false
      referencedRelation: "level_schemes"
      referencedColumns: ["code"]
    }
                  ]
                },"branch_rights": {
                  Row: {
                    "centre_id": string,"enabled": boolean,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"enabled"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "centre_id"?: string,"enabled"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "branch_rights_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: true
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"case_appointments": {
                  Row: {
                    "at": string,"case_id": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"place": string | null,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"case_id": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"place"?: string | null,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "at"?: string,"case_id"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"place"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "case_appointments_case_id_fkey"
      columns: ["case_id"]
isOneToOne: false
      referencedRelation: "case_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_appointments_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"case_documents": {
                  Row: {
                    "case_id": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"document_id": string | null,"id": string,"label": string,"note": string | null,"required": boolean,"sort": number,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"document_id"?: string | null,"id"?: string,"label": string,"note"?: string | null,"required"?: boolean,"sort"?: number,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "case_id"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"document_id"?: string | null,"id"?: string,"label"?: string,"note"?: string | null,"required"?: boolean,"sort"?: number,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "case_documents_case_id_fkey"
      columns: ["case_id"]
isOneToOne: false
      referencedRelation: "case_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_documents_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_documents_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    }
                  ]
                },"case_files": {
                  Row: {
                    "centre_id": string,"closed_at": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"kind": string,"price": number,"product_id": string | null,"stage_changed_at": string,"stage_id": string,"start_date": string,"status": string,"student_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"closed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind": string,"price"?: number,"product_id"?: string | null,"stage_changed_at"?: string,"stage_id": string,"start_date"?: string,"status"?: string,"student_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"closed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"price"?: number,"product_id"?: string | null,"stage_changed_at"?: string,"stage_id"?: string,"start_date"?: string,"status"?: string,"student_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "case_files_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_files_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "case_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_files_stage_id_fkey"
      columns: ["stage_id"]
isOneToOne: false
      referencedRelation: "case_stages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_files_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "case_files_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"case_notes": {
                  Row: {
                    "author_id": string | null,"body": string,"case_id": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"kind": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"case_id": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"case_id"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "case_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "case_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_notes_case_id_fkey"
      columns: ["case_id"]
isOneToOne: false
      referencedRelation: "case_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_notes_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"case_products": {
                  Row: {
                    "active": boolean,"centre_id": string,"checklist": NonNullable<Json>,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"instalments": NonNullable<Json>,"kind": string,"name": string,"price": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"centre_id": string,"checklist"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"instalments"?: NonNullable<Json>,"kind": string,"name": string,"price": number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"centre_id"?: string,"checklist"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"instalments"?: NonNullable<Json>,"kind"?: string,"name"?: string,"price"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "case_products_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"case_stages": {
                  Row: {
                    "centre_id": string,"closes": boolean,"code": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"kind": string,"name": string | null,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"closes"?: boolean,"code"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind": string,"name"?: string | null,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"closes"?: boolean,"code"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"name"?: string | null,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "case_stages_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"centre_books": {
                  Row: {
                    "active": boolean,"book_id": string,"centre_id": string,"created_at": string,"created_by": string | null,"id": string,"level_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"book_id": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"level_id": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"book_id"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"level_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "centre_books_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centre_books_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centre_books_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"centre_exam_candidates": {
                  Row: {
                    "attempt": number,"centre_id": string,"created_at": string,"created_by": string | null,"exam_id": string,"id": string,"modules": (string)[],"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt": number,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"exam_id": string,"id"?: string,"modules": (string)[],"student_id": string
                  }
                  Update: {
                    "attempt"?: number,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"exam_id"?: string,"id"?: string,"modules"?: (string)[],"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "centre_exam_candidates_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centre_exam_candidates_exam_id_fkey"
      columns: ["exam_id"]
isOneToOne: false
      referencedRelation: "centre_exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centre_exam_candidates_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "centre_exam_candidates_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"centre_exams": {
                  Row: {
                    "centre_id": string,"class_id": string | null,"created_at": string,"created_by": string | null,"date": string,"deleted_at": string | null,"end_time": string | null,"format": string | null,"id": string,"level": Database["public"]['Enums']["level_code"] | null,"level_key": string | null,"max_points_per_module": number,"module_max": Json | null,"retake_of": string | null,"room": string | null,"room_id": string | null,"rule": Json | null,"start_time": string | null,"title": string | null,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"date": string,"deleted_at"?: string | null,"end_time"?: string | null,"format"?: string | null,"id"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key"?: string | null,"max_points_per_module": number,"module_max"?: Json | null,"retake_of"?: string | null,"room"?: string | null,"room_id"?: string | null,"rule"?: Json | null,"start_time"?: string | null,"title"?: string | null,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"date"?: string,"deleted_at"?: string | null,"end_time"?: string | null,"format"?: string | null,"id"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key"?: string | null,"max_points_per_module"?: number,"module_max"?: Json | null,"retake_of"?: string | null,"room"?: string | null,"room_id"?: string | null,"rule"?: Json | null,"start_time"?: string | null,"title"?: string | null,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "centre_exams_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centre_exams_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centre_exams_retake_of_fkey"
      columns: ["retake_of"]
isOneToOne: false
      referencedRelation: "centre_exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centre_exams_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"centres": {
                  Row: {
                    "branding": NonNullable<Json>,"city": string,"commission_settings": NonNullable<Json>,"config": NonNullable<Json>,"contact": NonNullable<Json>,"created_at": string,"created_by": string | null,"deleted_at": string | null,"details": NonNullable<Json>,"feature_overrides": NonNullable<Json>,"id": string,"is_platform": boolean,"languages": (string)[],"limits": NonNullable<Json>,"logo_path": string | null,"materials_model": string,"modules": NonNullable<Json>,"name": string,"organisation_id": string | null,"payment_policy": NonNullable<Json>,"plan_id": string | null,"plan_until": string | null,"settings": NonNullable<Json>,"status": string,"status_reason": string | null,"updated_at": string,"wholesale_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branding"?: NonNullable<Json>,"city": string,"commission_settings"?: NonNullable<Json>,"config"?: NonNullable<Json>,"contact"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"details"?: NonNullable<Json>,"feature_overrides"?: NonNullable<Json>,"id"?: string,"is_platform"?: boolean,"languages"?: (string)[],"limits"?: NonNullable<Json>,"logo_path"?: string | null,"materials_model"?: string,"modules"?: NonNullable<Json>,"name": string,"organisation_id"?: string | null,"payment_policy"?: NonNullable<Json>,"plan_id"?: string | null,"plan_until"?: string | null,"settings"?: NonNullable<Json>,"status"?: string,"status_reason"?: string | null,"updated_at"?: string,"wholesale_price"?: number
                  }
                  Update: {
                    "branding"?: NonNullable<Json>,"city"?: string,"commission_settings"?: NonNullable<Json>,"config"?: NonNullable<Json>,"contact"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"details"?: NonNullable<Json>,"feature_overrides"?: NonNullable<Json>,"id"?: string,"is_platform"?: boolean,"languages"?: (string)[],"limits"?: NonNullable<Json>,"logo_path"?: string | null,"materials_model"?: string,"modules"?: NonNullable<Json>,"name"?: string,"organisation_id"?: string | null,"payment_policy"?: NonNullable<Json>,"plan_id"?: string | null,"plan_until"?: string | null,"settings"?: NonNullable<Json>,"status"?: string,"status_reason"?: string | null,"updated_at"?: string,"wholesale_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "centres_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "centres_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"certificate_counters": {
                  Row: {
                    "centre_id": string,"last_value": number,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"last_value"?: number,"year": number
                  }
                  Update: {
                    "centre_id"?: string,"last_value"?: number,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificate_counters_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"certificate_templates": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_default": boolean,"language": string,"layout": NonNullable<Json>,"name": string,"signature_image_path": string | null,"stamp_image_path": string | null,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_default"?: boolean,"language"?: string,"layout"?: NonNullable<Json>,"name": string,"signature_image_path"?: string | null,"stamp_image_path"?: string | null,"type"?: string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_default"?: boolean,"language"?: string,"layout"?: NonNullable<Json>,"name"?: string,"signature_image_path"?: string | null,"stamp_image_path"?: string | null,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificate_templates_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"certificates": {
                  Row: {
                    "approved_by": string | null,"centre_id": string,"class_id": string | null,"created_at": string,"created_by": string | null,"data": NonNullable<Json>,"deleted_at": string | null,"enrolment_id": string | null,"id": string,"issued_at": string | null,"language": string,"level": Database["public"]['Enums']["level_code"] | null,"level_key": string,"number": string,"pdf_path": string | null,"prepared_by": string | null,"replaced_by": string | null,"revoked_reason": string | null,"status": string,"student_id": string,"template_id": string | null,"updated_at": string,"verification_token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_by"?: string | null,"centre_id": string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"data"?: NonNullable<Json>,"deleted_at"?: string | null,"enrolment_id"?: string | null,"id"?: string,"issued_at"?: string | null,"language"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key": string,"number": string,"pdf_path"?: string | null,"prepared_by"?: string | null,"replaced_by"?: string | null,"revoked_reason"?: string | null,"status"?: string,"student_id": string,"template_id"?: string | null,"updated_at"?: string,"verification_token"?: string
                  }
                  Update: {
                    "approved_by"?: string | null,"centre_id"?: string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"data"?: NonNullable<Json>,"deleted_at"?: string | null,"enrolment_id"?: string | null,"id"?: string,"issued_at"?: string | null,"language"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key"?: string,"number"?: string,"pdf_path"?: string | null,"prepared_by"?: string | null,"replaced_by"?: string | null,"revoked_reason"?: string | null,"status"?: string,"student_id"?: string,"template_id"?: string | null,"updated_at"?: string,"verification_token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificates_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "certificates_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_enrolment_id_fkey"
      columns: ["enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "certificates_prepared_by_fkey"
      columns: ["prepared_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "certificates_prepared_by_fkey"
      columns: ["prepared_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "certificate_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "certificates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "certificates_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "certificate_templates"
      referencedColumns: ["id"]
    }
                  ]
                },"class_assessments": {
                  Row: {
                    "assignment_id": string | null,"centre_id": string,"class_id": string,"created_at": string,"created_by": string | null,"date": string | null,"deleted_at": string | null,"for_student": string | null,"id": string,"kind": string,"label": string,"lesson_no": number | null,"max_score": number,"mode": string,"modules": (Database["public"]['Enums']["skill"])[],"move_reason": string | null,"moved": boolean,"plan_id": string | null,"plan_version": number | null,"seq": number,"session_id": string | null,"status": string,"updated_at": string,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id"?: string | null,"centre_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"date"?: string | null,"deleted_at"?: string | null,"for_student"?: string | null,"id"?: string,"kind": string,"label": string,"lesson_no"?: number | null,"max_score"?: number,"mode"?: string,"modules"?: (Database["public"]['Enums']["skill"])[],"move_reason"?: string | null,"moved"?: boolean,"plan_id"?: string | null,"plan_version"?: number | null,"seq"?: number,"session_id"?: string | null,"status"?: string,"updated_at"?: string,"weight"?: number
                  }
                  Update: {
                    "assignment_id"?: string | null,"centre_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"date"?: string | null,"deleted_at"?: string | null,"for_student"?: string | null,"id"?: string,"kind"?: string,"label"?: string,"lesson_no"?: number | null,"max_score"?: number,"mode"?: string,"modules"?: (Database["public"]['Enums']["skill"])[],"move_reason"?: string | null,"moved"?: boolean,"plan_id"?: string | null,"plan_version"?: number | null,"seq"?: number,"session_id"?: string | null,"status"?: string,"updated_at"?: string,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_assessments_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_assessments_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_assessments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_assessments_for_student_fkey"
      columns: ["for_student"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "class_assessments_for_student_fkey"
      columns: ["for_student"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_assessments_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "assessment_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_assessments_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"class_reps": {
                  Row: {
                    "centre_id": string,"class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_reps_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_reps_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_reps_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "class_reps_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"class_tutors": {
                  Row: {
                    "centre_id": string,"class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"tutor_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"tutor_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"tutor_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_tutors_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_tutors_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_tutors_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "class_tutors_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"classes": {
                  Row: {
                    "capacity": number | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"end_date": string,"id": string,"intake_label": string | null,"lesson_count": number | null,"level_id": string,"name": string,"price_book": number | null,"price_course": number | null,"registration": string,"room": string | null,"room_id": string | null,"schedule": NonNullable<Json>,"start_date": string,"status": string,"teacher_id": string | null,"time_slot_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date": string,"id"?: string,"intake_label"?: string | null,"lesson_count"?: number | null,"level_id": string,"name": string,"price_book"?: number | null,"price_course"?: number | null,"registration"?: string,"room"?: string | null,"room_id"?: string | null,"schedule"?: NonNullable<Json>,"start_date": string,"status"?: string,"teacher_id"?: string | null,"time_slot_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "capacity"?: number | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date"?: string,"id"?: string,"intake_label"?: string | null,"lesson_count"?: number | null,"level_id"?: string,"name"?: string,"price_book"?: number | null,"price_course"?: number | null,"registration"?: string,"room"?: string | null,"room_id"?: string | null,"schedule"?: NonNullable<Json>,"start_date"?: string,"status"?: string,"teacher_id"?: string | null,"time_slot_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "classes_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "classes_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "classes_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "classes_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "classes_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "classes_time_slot_id_fkey"
      columns: ["time_slot_id"]
isOneToOne: false
      referencedRelation: "time_slots"
      referencedColumns: ["id"]
    }
                  ]
                },"commissions": {
                  Row: {
                    "app_pass_id": string,"centre_id": string,"centre_share": number,"created_at": string,"created_by": string | null,"deleted_at": string | null,"gross": number,"id": string,"payment_id": string,"platform_share": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "app_pass_id": string,"centre_id": string,"centre_share": number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"gross": number,"id"?: string,"payment_id": string,"platform_share": number,"updated_at"?: string
                  }
                  Update: {
                    "app_pass_id"?: string,"centre_id"?: string,"centre_share"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"gross"?: number,"id"?: string,"payment_id"?: string,"platform_share"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commissions_app_pass_id_fkey"
      columns: ["app_pass_id"]
isOneToOne: true
      referencedRelation: "app_passes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commissions_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commissions_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"content_answers": {
                  Row: {
                    "answers": NonNullable<Json>,"created_at": string,"created_by": string | null,"item_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"item_id": string,"updated_at"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"item_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_answers_item_id_fkey"
      columns: ["item_id"]
isOneToOne: true
      referencedRelation: "content_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_answers_item_id_fkey"
      columns: ["item_id"]
isOneToOne: true
      referencedRelation: "learning_content"
      referencedColumns: ["id"]
    }
                  ]
                },"content_attempts": {
                  Row: {
                    "answers": NonNullable<Json>,"centre_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"details": Json | null,"id": string,"item_id": string,"max_score": number | null,"profile_id": string,"score": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"details"?: Json | null,"id"?: string,"item_id": string,"max_score"?: number | null,"profile_id": string,"score"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"details"?: Json | null,"id"?: string,"item_id"?: string,"max_score"?: number | null,"profile_id"?: string,"score"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_attempts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_attempts_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_attempts_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "learning_content"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_attempts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "content_attempts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"content_items": {
                  Row: {
                    "audio_path": string | null,"body": NonNullable<Json>,"book_id": string | null,"book_page": number | null,"book_ref": string | null,"centre_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"exercise_no": string | null,"id": string,"is_free_sample": boolean,"kind": string,"language": string,"level": Database["public"]['Enums']["level_code"],"published": boolean,"scope": string,"skill": Database["public"]['Enums']["skill"],"sort": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audio_path"?: string | null,"body"?: NonNullable<Json>,"book_id"?: string | null,"book_page"?: number | null,"book_ref"?: string | null,"centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exercise_no"?: string | null,"id"?: string,"is_free_sample"?: boolean,"kind"?: string,"language"?: string,"level": Database["public"]['Enums']["level_code"],"published"?: boolean,"scope": string,"skill": Database["public"]['Enums']["skill"],"sort"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "audio_path"?: string | null,"body"?: NonNullable<Json>,"book_id"?: string | null,"book_page"?: number | null,"book_ref"?: string | null,"centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exercise_no"?: string | null,"id"?: string,"is_free_sample"?: boolean,"kind"?: string,"language"?: string,"level"?: Database["public"]['Enums']["level_code"],"published"?: boolean,"scope"?: string,"skill"?: Database["public"]['Enums']["skill"],"sort"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_items_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_items_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_items_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    }
                  ]
                },"course_plan_items": {
                  Row: {
                    "centre_id": string,"class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"done_on": string | null,"id": string,"kind": string,"minutes": number,"note": string | null,"sort": number,"textbook_lesson_id": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"done_on"?: string | null,"id"?: string,"kind"?: string,"minutes": number,"note"?: string | null,"sort"?: number,"textbook_lesson_id"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"done_on"?: string | null,"id"?: string,"kind"?: string,"minutes"?: number,"note"?: string | null,"sort"?: number,"textbook_lesson_id"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_plan_items_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "course_plan_items_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "course_plan_items_textbook_lesson_id_fkey"
      columns: ["textbook_lesson_id"]
isOneToOne: false
      referencedRelation: "textbook_lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"desk_tasks": {
                  Row: {
                    "alert_id": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"done_at": string | null,"done_by": string | null,"id": string,"kind": string,"note": string | null,"requested_by": string | null,"result_note": string | null,"status": string,"student_id": string,"student_membership_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"done_at"?: string | null,"done_by"?: string | null,"id"?: string,"kind"?: string,"note"?: string | null,"requested_by"?: string | null,"result_note"?: string | null,"status"?: string,"student_id": string,"student_membership_id": string,"updated_at"?: string
                  }
                  Update: {
                    "alert_id"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"done_at"?: string | null,"done_by"?: string | null,"id"?: string,"kind"?: string,"note"?: string | null,"requested_by"?: string | null,"result_note"?: string | null,"status"?: string,"student_id"?: string,"student_membership_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "desk_tasks_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "absence_alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "desk_tasks_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "desk_tasks_done_by_fkey"
      columns: ["done_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "desk_tasks_done_by_fkey"
      columns: ["done_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "desk_tasks_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "desk_tasks_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "desk_tasks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "desk_tasks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "desk_tasks_student_membership_id_fkey"
      columns: ["student_membership_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"mime_type": string | null,"owner_profile_id": string | null,"owner_type": string,"size_bytes": number | null,"storage_path": string,"title": string,"type": string,"updated_at": string,"uploaded_by": string | null,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"mime_type"?: string | null,"owner_profile_id"?: string | null,"owner_type"?: string,"size_bytes"?: number | null,"storage_path": string,"title": string,"type": string,"updated_at"?: string,"uploaded_by"?: string | null,"visibility"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"mime_type"?: string | null,"owner_profile_id"?: string | null,"owner_type"?: string,"size_bytes"?: number | null,"storage_path"?: string,"title"?: string,"type"?: string,"updated_at"?: string,"uploaded_by"?: string | null,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_owner_profile_id_fkey"
      columns: ["owner_profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "documents_owner_profile_id_fkey"
      columns: ["owner_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"enrolments": {
                  Row: {
                    "centre_id": string,"class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"enrolled_at": string,"id": string,"status": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"enrolled_at"?: string,"id"?: string,"status"?: string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"enrolled_at"?: string,"id"?: string,"status"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enrolments_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrolments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrolments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "enrolments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"exam_providers": {
                  Row: {
                    "code": string,"created_at": string,"created_by": string | null,"language": string | null,"name": string,"scheme": string,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"created_by"?: string | null,"language"?: string | null,"name": string,"scheme"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"created_by"?: string | null,"language"?: string | null,"name"?: string,"scheme"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exam_providers_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "exam_providers_scheme_fkey"
      columns: ["scheme"]
isOneToOne: false
      referencedRelation: "level_schemes"
      referencedColumns: ["code"]
    }
                  ]
                },"exam_registrations": {
                  Row: {
                    "centre_exam_id": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"official_exam_session_id": string | null,"paid": boolean,"status": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_exam_id"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"official_exam_session_id"?: string | null,"paid"?: boolean,"status"?: string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_exam_id"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"official_exam_session_id"?: string | null,"paid"?: boolean,"status"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exam_registrations_centre_exam_id_fkey"
      columns: ["centre_exam_id"]
isOneToOne: false
      referencedRelation: "centre_exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_registrations_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_registrations_official_exam_session_id_fkey"
      columns: ["official_exam_session_id"]
isOneToOne: false
      referencedRelation: "official_exam_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_registrations_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "exam_registrations_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"exam_results": {
                  Row: {
                    "attempt": number,"carried": (string)[],"centre_exam_id": string | null,"centre_id": string,"certificate_date": string | null,"certificate_photo_path": string | null,"created_at": string,"created_by": string | null,"date": string,"deleted_at": string | null,"exam_kind": string,"format": string | null,"horen": number | null,"id": string,"language": string,"lesen": number | null,"level": Database["public"]['Enums']["level_code"] | null,"level_key": string | null,"max_points_per_module": number,"module_max": Json | null,"official_exam_session_id": string | null,"passed": boolean | null,"provider": string | null,"schreiben": number | null,"sprechen": number | null,"student_id": string,"total": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt"?: number,"carried"?: (string)[],"centre_exam_id"?: string | null,"centre_id": string,"certificate_date"?: string | null,"certificate_photo_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"date": string,"deleted_at"?: string | null,"exam_kind"?: string,"format"?: string | null,"horen"?: number | null,"id"?: string,"language"?: string,"lesen"?: number | null,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key"?: string | null,"max_points_per_module"?: number,"module_max"?: Json | null,"official_exam_session_id"?: string | null,"passed"?: boolean | null,"provider"?: string | null,"schreiben"?: number | null,"sprechen"?: number | null,"student_id": string,"total"?: never,"updated_at"?: string
                  }
                  Update: {
                    "attempt"?: number,"carried"?: (string)[],"centre_exam_id"?: string | null,"centre_id"?: string,"certificate_date"?: string | null,"certificate_photo_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"date"?: string,"deleted_at"?: string | null,"exam_kind"?: string,"format"?: string | null,"horen"?: number | null,"id"?: string,"language"?: string,"lesen"?: number | null,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key"?: string | null,"max_points_per_module"?: number,"module_max"?: Json | null,"official_exam_session_id"?: string | null,"passed"?: boolean | null,"provider"?: string | null,"schreiben"?: number | null,"sprechen"?: number | null,"student_id"?: string,"total"?: never,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exam_results_centre_exam_id_fkey"
      columns: ["centre_exam_id"]
isOneToOne: false
      referencedRelation: "centre_exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_results_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_results_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "exam_results_official_exam_session_id_fkey"
      columns: ["official_exam_session_id"]
isOneToOne: false
      referencedRelation: "official_exam_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "exam_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_checkouts": {
                  Row: {
                    "allocated": number | null,"amount": number,"batch_id": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"fee_ids": (string)[] | null,"id": string,"method": Database["public"]['Enums']["payment_method"],"paid_at": string | null,"payer_id": string | null,"phone": string | null,"provider": string,"provider_ref": string,"provider_txn": string | null,"status": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allocated"?: number | null,"amount": number,"batch_id"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_ids"?: (string)[] | null,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"paid_at"?: string | null,"payer_id"?: string | null,"phone"?: string | null,"provider": string,"provider_ref": string,"provider_txn"?: string | null,"status"?: string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "allocated"?: number | null,"amount"?: number,"batch_id"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_ids"?: (string)[] | null,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"paid_at"?: string | null,"payer_id"?: string | null,"phone"?: string | null,"provider"?: string,"provider_ref"?: string,"provider_txn"?: string | null,"status"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_checkouts_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "payment_batches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_checkouts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_checkouts_payer_id_fkey"
      columns: ["payer_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "fee_checkouts_payer_id_fkey"
      columns: ["payer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_checkouts_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "fee_checkouts_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_plans": {
                  Row: {
                    "active": boolean,"book_fee": number,"book_mode": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"discounts": NonNullable<Json>,"hourly_rate": number | null,"hours": number | null,"id": string,"instalments": NonNullable<Json>,"is_default": boolean,"level_id": string | null,"monthly_amount": number | null,"months": number | null,"name": string,"package_level_ids": (string)[],"registration_fee": number,"scheme": string,"shared_from": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"book_fee"?: number,"book_mode"?: string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"discounts"?: NonNullable<Json>,"hourly_rate"?: number | null,"hours"?: number | null,"id"?: string,"instalments"?: NonNullable<Json>,"is_default"?: boolean,"level_id"?: string | null,"monthly_amount"?: number | null,"months"?: number | null,"name": string,"package_level_ids"?: (string)[],"registration_fee"?: number,"scheme"?: string,"shared_from"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"book_fee"?: number,"book_mode"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"discounts"?: NonNullable<Json>,"hourly_rate"?: number | null,"hours"?: number | null,"id"?: string,"instalments"?: NonNullable<Json>,"is_default"?: boolean,"level_id"?: string | null,"monthly_amount"?: number | null,"months"?: number | null,"name"?: string,"package_level_ids"?: (string)[],"registration_fee"?: number,"scheme"?: string,"shared_from"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_plans_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_plans_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_plans_shared_from_fkey"
      columns: ["shared_from"]
isOneToOne: false
      referencedRelation: "fee_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"fees": {
                  Row: {
                    "adjust_reason": string | null,"amount": number,"case_file_id": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"discount_code": string | null,"due_date": string,"enrolment_id": string | null,"id": string,"instalment_no": number | null,"label": string | null,"original_amount": number | null,"plan_id": string | null,"student_id": string,"type": Database["public"]['Enums']["fee_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "adjust_reason"?: string | null,"amount": number,"case_file_id"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"discount_code"?: string | null,"due_date"?: string,"enrolment_id"?: string | null,"id"?: string,"instalment_no"?: number | null,"label"?: string | null,"original_amount"?: number | null,"plan_id"?: string | null,"student_id": string,"type": Database["public"]['Enums']["fee_type"],"updated_at"?: string
                  }
                  Update: {
                    "adjust_reason"?: string | null,"amount"?: number,"case_file_id"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"discount_code"?: string | null,"due_date"?: string,"enrolment_id"?: string | null,"id"?: string,"instalment_no"?: number | null,"label"?: string | null,"original_amount"?: number | null,"plan_id"?: string | null,"student_id"?: string,"type"?: Database["public"]['Enums']["fee_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fees_case_file_id_fkey"
      columns: ["case_file_id"]
isOneToOne: false
      referencedRelation: "case_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fees_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fees_enrolment_id_fkey"
      columns: ["enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fees_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "fee_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fees_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "fees_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_scores": {
                  Row: {
                    "centre_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"duration_ms": number,"game": string,"id": string,"level": Database["public"]['Enums']["level_code"] | null,"max_score": number,"profile_id": string,"score": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_ms": number,"game": string,"id"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"max_score": number,"profile_id": string,"score": number,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_ms"?: number,"game"?: string,"id"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"max_score"?: number,"profile_id"?: string,"score"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_scores_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_scores_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "game_scores_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"grades": {
                  Row: {
                    "assessment": string,"centre_exam_id": string | null,"centre_id": string,"class_assessment_id": string | null,"class_id": string,"created_at": string,"created_by": string | null,"date": string,"deleted_at": string | null,"id": string,"max_score": number,"module": Database["public"]['Enums']["skill"] | null,"score": number,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment": string,"centre_exam_id"?: string | null,"centre_id": string,"class_assessment_id"?: string | null,"class_id": string,"created_at"?: string,"created_by"?: string | null,"date"?: string,"deleted_at"?: string | null,"id"?: string,"max_score"?: number,"module"?: Database["public"]['Enums']["skill"] | null,"score": number,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "assessment"?: string,"centre_exam_id"?: string | null,"centre_id"?: string,"class_assessment_id"?: string | null,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"date"?: string,"deleted_at"?: string | null,"id"?: string,"max_score"?: number,"module"?: Database["public"]['Enums']["skill"] | null,"score"?: number,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "grades_centre_exam_id_fkey"
      columns: ["centre_exam_id"]
isOneToOne: false
      referencedRelation: "centre_exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "grades_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "grades_class_assessment_id_fkey"
      columns: ["class_assessment_id"]
isOneToOne: false
      referencedRelation: "class_assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "grades_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "grades_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "grades_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"guardianships": {
                  Row: {
                    "centre_id": string,"consent_at": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"guardian_id": string,"id": string,"invited_by": string | null,"relation": string,"sees_finance": boolean,"status": string,"student_id": string,"student_membership_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"consent_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"guardian_id": string,"id"?: string,"invited_by"?: string | null,"relation"?: string,"sees_finance"?: boolean,"status"?: string,"student_id": string,"student_membership_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"consent_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"guardian_id"?: string,"id"?: string,"invited_by"?: string | null,"relation"?: string,"sees_finance"?: boolean,"status"?: string,"student_id"?: string,"student_membership_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardianships_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardianships_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "guardianships_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardianships_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "guardianships_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardianships_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "guardianships_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardianships_student_membership_id_fkey"
      columns: ["student_membership_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    }
                  ]
                },"intake_requests": {
                  Row: {
                    "cancel_reason": string | null,"centre_id": string,"class_id": string | null,"created_at": string,"created_by": string | null,"decided_at": string | null,"decided_by": string | null,"deleted_at": string | null,"enrolment_id": string | null,"id": string,"level_id": string,"note": string | null,"prospect_name": string | null,"prospect_phone": string | null,"source": string,"status": string,"student_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"centre_id": string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"deleted_at"?: string | null,"enrolment_id"?: string | null,"id"?: string,"level_id": string,"note"?: string | null,"prospect_name"?: string | null,"prospect_phone"?: string | null,"source"?: string,"status"?: string,"student_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "cancel_reason"?: string | null,"centre_id"?: string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"deleted_at"?: string | null,"enrolment_id"?: string | null,"id"?: string,"level_id"?: string,"note"?: string | null,"prospect_name"?: string | null,"prospect_phone"?: string | null,"source"?: string,"status"?: string,"student_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "intake_requests_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "intake_requests_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "intake_requests_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "intake_requests_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "intake_requests_enrolment_id_fkey"
      columns: ["enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "intake_requests_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "intake_requests_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "intake_requests_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"languages": {
                  Row: {
                    "active": boolean,"code": string,"course_names": NonNullable<Json>,"created_at": string,"created_by": string | null,"default_scheme": string,"names": NonNullable<Json>,"native_name": string,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"course_names": NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"default_scheme"?: string,"names": NonNullable<Json>,"native_name": string,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"course_names"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"default_scheme"?: string,"names"?: NonNullable<Json>,"native_name"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "languages_scheme_fk"
      columns: ["default_scheme"]
isOneToOne: false
      referencedRelation: "level_schemes"
      referencedColumns: ["code"]
    }
                  ]
                },"learner_profiles": {
                  Row: {
                    "certificates": NonNullable<Json>,"created_at": string,"created_by": string | null,"deleted_at": string | null,"goal": string,"goal_note": string | null,"has_certificates": boolean,"language": string,"level_key": string,"profile_id": string,"scheme": string,"source": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "certificates"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"goal": string,"goal_note"?: string | null,"has_certificates"?: boolean,"language": string,"level_key": string,"profile_id": string,"scheme": string,"source"?: string,"updated_at"?: string
                  }
                  Update: {
                    "certificates"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"goal"?: string,"goal_note"?: string | null,"has_certificates"?: boolean,"language"?: string,"level_key"?: string,"profile_id"?: string,"scheme"?: string,"source"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "learner_profiles_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "learner_profiles_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "learner_profiles_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "learner_profiles_scheme_fkey"
      columns: ["scheme"]
isOneToOne: false
      referencedRelation: "level_schemes"
      referencedColumns: ["code"]
    }
                  ]
                },"level_scheme_items": {
                  Row: {
                    "cefr": Database["public"]['Enums']["level_code"] | null,"key": string,"label": string,"scheme": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cefr"?: Database["public"]['Enums']["level_code"] | null,"key": string,"label": string,"scheme": string,"sort": number
                  }
                  Update: {
                    "cefr"?: Database["public"]['Enums']["level_code"] | null,"key"?: string,"label"?: string,"scheme"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "level_scheme_items_scheme_fkey"
      columns: ["scheme"]
isOneToOne: false
      referencedRelation: "level_schemes"
      referencedColumns: ["code"]
    }
                  ]
                },"level_schemes": {
                  Row: {
                    "code": string,"created_at": string,"created_by": string | null,"custom": boolean,"names": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"created_by"?: string | null,"custom"?: boolean,"names": NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"created_by"?: string | null,"custom"?: boolean,"names"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"levels": {
                  Row: {
                    "centre_id": string,"code": Database["public"]['Enums']["level_code"] | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"duration_weeks": number,"hours_total": number,"id": string,"language": string,"level_key": string,"name": string,"price_app_pass": number,"price_book": number,"price_course": number,"price_exam": number,"scheme": string,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"code"?: Database["public"]['Enums']["level_code"] | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_weeks"?: number,"hours_total"?: number,"id"?: string,"language"?: string,"level_key": string,"name": string,"price_app_pass"?: number,"price_book"?: number,"price_course"?: number,"price_exam"?: number,"scheme"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"code"?: Database["public"]['Enums']["level_code"] | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_weeks"?: number,"hours_total"?: number,"id"?: string,"language"?: string,"level_key"?: string,"name"?: string,"price_app_pass"?: number,"price_book"?: number,"price_course"?: number,"price_exam"?: number,"scheme"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "levels_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "levels_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "levels_scheme_fkey"
      columns: ["scheme"]
isOneToOne: false
      referencedRelation: "level_schemes"
      referencedColumns: ["code"]
    }
                  ]
                },"materials_payments": {
                  Row: {
                    "amount": number,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"method": string,"month": string,"note": string | null,"reference": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"method"?: string,"month": string,"note"?: string | null,"reference"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"method"?: string,"month"?: string,"note"?: string | null,"reference"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "materials_payments_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "centre_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"no_smartphone": boolean,"owner_kind": string | null,"permissions": NonNullable<Json>,"profile_id": string,"role": Database["public"]['Enums']["app_role"],"status": Database["public"]['Enums']["membership_status"],"student_number": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"no_smartphone"?: boolean,"owner_kind"?: string | null,"permissions"?: NonNullable<Json>,"profile_id": string,"role": Database["public"]['Enums']["app_role"],"status"?: Database["public"]['Enums']["membership_status"],"student_number"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"no_smartphone"?: boolean,"owner_kind"?: string | null,"permissions"?: NonNullable<Json>,"profile_id"?: string,"role"?: Database["public"]['Enums']["app_role"],"status"?: Database["public"]['Enums']["membership_status"],"student_number"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "memberships_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mistakes": {
                  Row: {
                    "centre_id": string | null,"context": string | null,"correction": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"ease": number,"error_type": string | null,"explanation": string | null,"id": string,"interval_days": number,"language": string,"level": Database["public"]['Enums']["level_code"] | null,"next_review_at": string,"original": string,"profile_id": string,"reps": number,"resolved_at": string | null,"review_count": number,"source": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"context"?: string | null,"correction": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"ease"?: number,"error_type"?: string | null,"explanation"?: string | null,"id"?: string,"interval_days"?: number,"language"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"next_review_at"?: string,"original": string,"profile_id": string,"reps"?: number,"resolved_at"?: string | null,"review_count"?: number,"source": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string | null,"context"?: string | null,"correction"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"ease"?: number,"error_type"?: string | null,"explanation"?: string | null,"id"?: string,"interval_days"?: number,"language"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"next_review_at"?: string,"original"?: string,"profile_id"?: string,"reps"?: number,"resolved_at"?: string | null,"review_count"?: number,"source"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mistakes_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mistakes_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mistakes_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "mistakes_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mock_attempts": {
                  Row: {
                    "centre_id": string | null,"created_at": string,"created_by": string | null,"deadline_at": string,"deleted_at": string | null,"finished_at": string | null,"id": string,"item_id": string,"language": string,"level": Database["public"]['Enums']["level_code"],"low_modules": (string)[],"modules": NonNullable<Json>,"passed": boolean | null,"profile_id": string,"started_at": string,"status": string,"total_pct": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deadline_at": string,"deleted_at"?: string | null,"finished_at"?: string | null,"id"?: string,"item_id": string,"language"?: string,"level": Database["public"]['Enums']["level_code"],"low_modules"?: (string)[],"modules"?: NonNullable<Json>,"passed"?: boolean | null,"profile_id": string,"started_at"?: string,"status"?: string,"total_pct"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deadline_at"?: string,"deleted_at"?: string | null,"finished_at"?: string | null,"id"?: string,"item_id"?: string,"language"?: string,"level"?: Database["public"]['Enums']["level_code"],"low_modules"?: (string)[],"modules"?: NonNullable<Json>,"passed"?: boolean | null,"profile_id"?: string,"started_at"?: string,"status"?: string,"total_pct"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mock_attempts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mock_attempts_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mock_attempts_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "learning_content"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mock_attempts_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mock_attempts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "mock_attempts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_deliveries": {
                  Row: {
                    "attempts": number,"body": string,"centre_id": string | null,"channel": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"delivered_at": string | null,"id": string,"kind": string,"last_error": string | null,"next_attempt_at": string,"notification_id": string,"profile_id": string,"provider": string | null,"provider_ref": string | null,"sent_at": string | null,"status": string,"to_address": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"body": string,"centre_id"?: string | null,"channel": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"delivered_at"?: string | null,"id"?: string,"kind": string,"last_error"?: string | null,"next_attempt_at"?: string,"notification_id": string,"profile_id": string,"provider"?: string | null,"provider_ref"?: string | null,"sent_at"?: string | null,"status"?: string,"to_address"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"body"?: string,"centre_id"?: string | null,"channel"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"delivered_at"?: string | null,"id"?: string,"kind"?: string,"last_error"?: string | null,"next_attempt_at"?: string,"notification_id"?: string,"profile_id"?: string,"provider"?: string | null,"provider_ref"?: string | null,"sent_at"?: string | null,"status"?: string,"to_address"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_deliveries_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_deliveries_notification_id_fkey"
      columns: ["notification_id"]
isOneToOne: false
      referencedRelation: "notifications"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_deliveries_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "notification_deliveries_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_prefs": {
                  Row: {
                    "channel": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"enabled": boolean,"id": string,"kind": string,"profile_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"enabled": boolean,"id"?: string,"kind"?: string,"profile_id": string,"updated_at"?: string
                  }
                  Update: {
                    "channel"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"enabled"?: boolean,"id"?: string,"kind"?: string,"profile_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_prefs_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "notification_prefs_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_templates": {
                  Row: {
                    "body": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"kind": string,"lang": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind": string,"lang": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"lang"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_templates_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "centre_id": string | null,"channel": string,"created_at": string,"created_by": string | null,"dedupe_key": string | null,"id": string,"payload": NonNullable<Json>,"profile_id": string,"read_at": string | null,"status": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"channel"?: string,"created_at"?: string,"created_by"?: string | null,"dedupe_key"?: string | null,"id"?: string,"payload"?: NonNullable<Json>,"profile_id": string,"read_at"?: string | null,"status"?: string,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string | null,"channel"?: string,"created_at"?: string,"created_by"?: string | null,"dedupe_key"?: string | null,"id"?: string,"payload"?: NonNullable<Json>,"profile_id"?: string,"read_at"?: string | null,"status"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "notifications_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"official_exam_changes": {
                  Row: {
                    "change_type": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"payload": NonNullable<Json>,"previous": Json | null,"reviewed_at": string | null,"reviewed_by": string | null,"session_id": string | null,"source_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "change_type": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"payload": NonNullable<Json>,"previous"?: Json | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"session_id"?: string | null,"source_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "change_type"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"payload"?: NonNullable<Json>,"previous"?: Json | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"session_id"?: string | null,"source_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "official_exam_changes_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "official_exam_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "official_exam_changes_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "official_exam_sources"
      referencedColumns: ["id"]
    }
                  ]
                },"official_exam_sessions": {
                  Row: {
                    "city": string,"created_at": string,"created_by": string | null,"currency": string,"deleted_at": string | null,"exam_date": string,"fee": number | null,"fetched_at": string | null,"id": string,"is_sample": boolean,"language": string,"level": Database["public"]['Enums']["level_code"] | null,"level_key": string,"manual": boolean,"provider": string,"registration_end": string | null,"registration_start": string | null,"source_id": string | null,"source_url": string | null,"status": string,"updated_at": string,"venue": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "city": string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"deleted_at"?: string | null,"exam_date": string,"fee"?: number | null,"fetched_at"?: string | null,"id"?: string,"is_sample"?: boolean,"language"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key": string,"manual"?: boolean,"provider": string,"registration_end"?: string | null,"registration_start"?: string | null,"source_id"?: string | null,"source_url"?: string | null,"status"?: string,"updated_at"?: string,"venue"?: string | null
                  }
                  Update: {
                    "city"?: string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"deleted_at"?: string | null,"exam_date"?: string,"fee"?: number | null,"fetched_at"?: string | null,"id"?: string,"is_sample"?: boolean,"language"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"level_key"?: string,"manual"?: boolean,"provider"?: string,"registration_end"?: string | null,"registration_start"?: string | null,"source_id"?: string | null,"source_url"?: string | null,"status"?: string,"updated_at"?: string,"venue"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "official_exam_sessions_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "official_exam_sessions_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "official_exam_sources"
      referencedColumns: ["id"]
    }
                  ]
                },"official_exam_sources": {
                  Row: {
                    "active": boolean,"auto_publish": boolean,"city": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"language": string | null,"last_error": string | null,"last_fetched_at": string | null,"last_session_count": number | null,"last_status": string | null,"name": string,"notes": string | null,"provider": string,"updated_at": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"auto_publish"?: boolean,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"language"?: string | null,"last_error"?: string | null,"last_fetched_at"?: string | null,"last_session_count"?: number | null,"last_status"?: string | null,"name": string,"notes"?: string | null,"provider": string,"updated_at"?: string,"url"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"auto_publish"?: boolean,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"language"?: string | null,"last_error"?: string | null,"last_fetched_at"?: string | null,"last_session_count"?: number | null,"last_status"?: string | null,"name"?: string,"notes"?: string | null,"provider"?: string,"updated_at"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "official_exam_sources_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    }
                  ]
                },"organisation_members": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"organisation_id": string,"profile_id": string,"role": string,"status": Database["public"]['Enums']["membership_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"organisation_id": string,"profile_id": string,"role"?: string,"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"organisation_id"?: string,"profile_id"?: string,"role"?: string,"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organisation_members_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organisation_members_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "organisation_members_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organisations": {
                  Row: {
                    "contact": NonNullable<Json>,"created_at": string,"created_by": string | null,"deleted_at": string | null,"headquarters_id": string | null,"id": string,"name": string,"settings": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"headquarters_id"?: string | null,"id"?: string,"name": string,"settings"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "contact"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"headquarters_id"?: string | null,"id"?: string,"name"?: string,"settings"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organisations_headquarters_id_fkey"
      columns: ["headquarters_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"pass_allocations": {
                  Row: {
                    "centre_id": string,"class_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"level_id": string,"month": string,"pass_id": string,"price": number,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"level_id": string,"month": string,"pass_id": string,"price": number,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"level_id"?: string,"month"?: string,"pass_id"?: string,"price"?: number,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pass_allocations_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pass_allocations_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pass_allocations_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pass_allocations_pass_id_fkey"
      columns: ["pass_id"]
isOneToOne: false
      referencedRelation: "app_passes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pass_allocations_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "pass_allocations_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_batches": {
                  Row: {
                    "amount": number,"captured_at": string | null,"centre_id": string,"client_key": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"method": Database["public"]['Enums']["payment_method"],"note": string | null,"received_by": string | null,"reference": string | null,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"captured_at"?: string | null,"centre_id": string,"client_key"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"note"?: string | null,"received_by"?: string | null,"reference"?: string | null,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"captured_at"?: string | null,"centre_id"?: string,"client_key"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"note"?: string | null,"received_by"?: string | null,"reference"?: string | null,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_batches_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_batches_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payment_batches_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_batches_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payment_batches_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_blocks": {
                  Row: {
                    "auto": boolean,"blocked_at": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"exempt_until": string | null,"id": string,"lift_reason": string | null,"lifted_at": string | null,"lifted_by": string | null,"reason": string,"scopes": (string)[],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto"?: boolean,"blocked_at"?: string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exempt_until"?: string | null,"id"?: string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason": string,"scopes"?: (string)[],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "auto"?: boolean,"blocked_at"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exempt_until"?: string | null,"id"?: string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason"?: string,"scopes"?: (string)[],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_blocks_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_blocks_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payment_blocks_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_blocks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payment_blocks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_settings": {
                  Row: {
                    "account_hold_hours": number,"collect_fee_percent": number,"daily_payout_limit": number,"id": boolean,"max_payout": number,"min_payout": number,"payout_fee_fixed": number,"payout_fee_percent": number,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_hold_hours"?: number,"collect_fee_percent"?: number,"daily_payout_limit"?: number,"id"?: boolean,"max_payout"?: number,"min_payout"?: number,"payout_fee_fixed"?: number,"payout_fee_percent"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "account_hold_hours"?: number,"collect_fee_percent"?: number,"daily_payout_limit"?: number,"id"?: boolean,"max_payout"?: number,"min_payout"?: number,"payout_fee_fixed"?: number,"payout_fee_percent"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"batch_id": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"fee_id": string | null,"id": string,"method": Database["public"]['Enums']["payment_method"],"note": string | null,"paid_at": string | null,"provider": string,"provider_ref": string | null,"provider_status": Database["public"]['Enums']["provider_status"],"provider_txn": string | null,"purpose": string,"received_by": string | null,"reference": string | null,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"batch_id"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_id"?: string | null,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"note"?: string | null,"paid_at"?: string | null,"provider"?: string,"provider_ref"?: string | null,"provider_status"?: Database["public"]['Enums']["provider_status"],"provider_txn"?: string | null,"purpose"?: string,"received_by"?: string | null,"reference"?: string | null,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"batch_id"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_id"?: string | null,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"note"?: string | null,"paid_at"?: string | null,"provider"?: string,"provider_ref"?: string | null,"provider_status"?: Database["public"]['Enums']["provider_status"],"provider_txn"?: string | null,"purpose"?: string,"received_by"?: string | null,"reference"?: string | null,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "payment_batches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_fee_id_fkey"
      columns: ["fee_id"]
isOneToOne: false
      referencedRelation: "fee_balances"
      referencedColumns: ["fee_id"]
    },{
      foreignKeyName: "payments_fee_id_fkey"
      columns: ["fee_id"]
isOneToOne: false
      referencedRelation: "fees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payments_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payout_accounts": {
                  Row: {
                    "active_from": string,"added_by": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"holder_name": string,"id": string,"operator": string,"phone": string,"updated_at": string,"verified_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active_from": string,"added_by"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"holder_name": string,"id"?: string,"operator": string,"phone": string,"updated_at"?: string,"verified_name"?: string | null
                  }
                  Update: {
                    "active_from"?: string,"added_by"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"holder_name"?: string,"id"?: string,"operator"?: string,"phone"?: string,"updated_at"?: string,"verified_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payout_accounts_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payout_accounts_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_accounts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"payouts": {
                  Row: {
                    "amount": number,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"error": string | null,"fee": number,"id": string,"kind": string,"operator": string,"paid_at": string | null,"payout_account_id": string | null,"payroll_entry_id": string | null,"phone": string,"provider": string,"provider_ref": string,"provider_txn": string | null,"reason": string | null,"recipient_id": string | null,"recipient_name": string | null,"requested_by": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"error"?: string | null,"fee"?: number,"id"?: string,"kind": string,"operator": string,"paid_at"?: string | null,"payout_account_id"?: string | null,"payroll_entry_id"?: string | null,"phone": string,"provider": string,"provider_ref": string,"provider_txn"?: string | null,"reason"?: string | null,"recipient_id"?: string | null,"recipient_name"?: string | null,"requested_by"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"error"?: string | null,"fee"?: number,"id"?: string,"kind"?: string,"operator"?: string,"paid_at"?: string | null,"payout_account_id"?: string | null,"payroll_entry_id"?: string | null,"phone"?: string,"provider"?: string,"provider_ref"?: string,"provider_txn"?: string | null,"reason"?: string | null,"recipient_id"?: string | null,"recipient_name"?: string | null,"requested_by"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payouts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payouts_payout_account_id_fkey"
      columns: ["payout_account_id"]
isOneToOne: false
      referencedRelation: "payout_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payouts_payroll_entry_id_fkey"
      columns: ["payroll_entry_id"]
isOneToOne: false
      referencedRelation: "payroll_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payouts_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payouts_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payouts_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payouts_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payroll_entries": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deductions": NonNullable<Json>,"deleted_at": string | null,"gross": number,"hours": number,"id": string,"net": number,"paid_at": string | null,"paid_method": string | null,"paid_reference": string | null,"pay_type": string,"payout_id": string | null,"payslip_path": string | null,"period_end": string,"period_start": string,"rate": number,"salary": number,"status": string,"teacher_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deductions"?: NonNullable<Json>,"deleted_at"?: string | null,"gross"?: number,"hours"?: number,"id"?: string,"net"?: number,"paid_at"?: string | null,"paid_method"?: string | null,"paid_reference"?: string | null,"pay_type"?: string,"payout_id"?: string | null,"payslip_path"?: string | null,"period_end": string,"period_start": string,"rate"?: number,"salary"?: number,"status"?: string,"teacher_id": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deductions"?: NonNullable<Json>,"deleted_at"?: string | null,"gross"?: number,"hours"?: number,"id"?: string,"net"?: number,"paid_at"?: string | null,"paid_method"?: string | null,"paid_reference"?: string | null,"pay_type"?: string,"payout_id"?: string | null,"payslip_path"?: string | null,"period_end"?: string,"period_start"?: string,"rate"?: number,"salary"?: number,"status"?: string,"teacher_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payroll_entries_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payroll_entries_payout_fk"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payroll_entries_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "payroll_entries_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"plan_checkouts": {
                  Row: {
                    "amount": number,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"months": number,"paid_at": string | null,"plan_id": string,"provider": string,"provider_ref": string,"provider_txn": string | null,"status": string,"subscription_payment_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"months": number,"paid_at"?: string | null,"plan_id": string,"provider": string,"provider_ref": string,"provider_txn"?: string | null,"status"?: string,"subscription_payment_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"months"?: number,"paid_at"?: string | null,"plan_id"?: string,"provider"?: string,"provider_ref"?: string,"provider_txn"?: string | null,"status"?: string,"subscription_payment_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_checkouts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_checkouts_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_checkouts_subscription_payment_id_fkey"
      columns: ["subscription_payment_id"]
isOneToOne: false
      referencedRelation: "subscription_payments"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "active": boolean,"code": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string | null,"features": NonNullable<Json>,"id": string,"is_default": boolean,"limits": NonNullable<Json>,"modules": Json | null,"name": string,"price_month": number,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"features"?: NonNullable<Json>,"id"?: string,"is_default"?: boolean,"limits"?: NonNullable<Json>,"modules"?: Json | null,"name": string,"price_month"?: number,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"features"?: NonNullable<Json>,"id"?: string,"is_default"?: boolean,"limits"?: NonNullable<Json>,"modules"?: Json | null,"name"?: string,"price_month"?: number,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"created_by": string | null,"date_of_birth": string | null,"deleted_at": string | null,"email": string | null,"full_name": string,"gender": string | null,"id": string,"language": string,"phone": string | null,"place_of_birth": string | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth"?: string | null,"deleted_at"?: string | null,"email"?: string | null,"full_name": string,"gender"?: string | null,"id"?: string,"language"?: string,"phone"?: string | null,"place_of_birth"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth"?: string | null,"deleted_at"?: string | null,"email"?: string | null,"full_name"?: string,"gender"?: string | null,"id"?: string,"language"?: string,"phone"?: string | null,"place_of_birth"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"push_tokens": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"device": string | null,"id": string,"last_seen_at": string,"platform": string,"profile_id": string,"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"device"?: string | null,"id"?: string,"last_seen_at"?: string,"platform": string,"profile_id": string,"token": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"device"?: string | null,"id"?: string,"last_seen_at"?: string,"platform"?: string,"profile_id"?: string,"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "push_tokens_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"receipt_counters": {
                  Row: {
                    "centre_id": string,"last_value": number,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"last_value"?: number,"year": number
                  }
                  Update: {
                    "centre_id"?: string,"last_value"?: number,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "receipt_counters_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"receipts": {
                  Row: {
                    "balance_after": number | null,"batch_id": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"number": string,"payment_id": string,"pdf_path": string | null,"updated_at": string,"verification_token": string,"void_reason": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "balance_after"?: number | null,"batch_id"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"number": string,"payment_id": string,"pdf_path"?: string | null,"updated_at"?: string,"verification_token"?: string,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Update: {
                    "balance_after"?: number | null,"batch_id"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"number"?: string,"payment_id"?: string,"pdf_path"?: string | null,"updated_at"?: string,"verification_token"?: string,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "receipts_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "payment_batches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "receipts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "receipts_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "centre_id": string,"class_id": string,"created_at": string,"created_by": string | null,"data": NonNullable<Json>,"deleted_at": string | null,"enrolment_id": string,"fields": (string)[],"id": string,"issued_at": string | null,"language": string,"pdf_path": string | null,"period_key": string,"period_label": string,"signed_by": string | null,"signer_name": string | null,"status": string,"student_id": string,"teacher_comment": string | null,"trigger": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"data": NonNullable<Json>,"deleted_at"?: string | null,"enrolment_id": string,"fields": (string)[],"id"?: string,"issued_at"?: string | null,"language"?: string,"pdf_path"?: string | null,"period_key": string,"period_label": string,"signed_by"?: string | null,"signer_name"?: string | null,"status"?: string,"student_id": string,"teacher_comment"?: string | null,"trigger"?: string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"data"?: NonNullable<Json>,"deleted_at"?: string | null,"enrolment_id"?: string,"fields"?: (string)[],"id"?: string,"issued_at"?: string | null,"language"?: string,"pdf_path"?: string | null,"period_key"?: string,"period_label"?: string,"signed_by"?: string | null,"signer_name"?: string | null,"status"?: string,"student_id"?: string,"teacher_comment"?: string | null,"trigger"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_enrolment_id_fkey"
      columns: ["enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_signed_by_fkey"
      columns: ["signed_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "reports_signed_by_fkey"
      columns: ["signed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "reports_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"review_cards": {
                  Row: {
                    "back": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"ease": number,"front": string,"hint": string | null,"id": string,"interval_days": number,"kind": string,"level": Database["public"]['Enums']["level_code"] | null,"next_review_at": string,"profile_id": string,"reps": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "back": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"ease"?: number,"front": string,"hint"?: string | null,"id"?: string,"interval_days"?: number,"kind": string,"level"?: Database["public"]['Enums']["level_code"] | null,"next_review_at"?: string,"profile_id": string,"reps"?: number,"updated_at"?: string
                  }
                  Update: {
                    "back"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"ease"?: number,"front"?: string,"hint"?: string | null,"id"?: string,"interval_days"?: number,"kind"?: string,"level"?: Database["public"]['Enums']["level_code"] | null,"next_review_at"?: string,"profile_id"?: string,"reps"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_cards_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "review_cards_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"rooms": {
                  Row: {
                    "capacity": number | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"name": string,"note": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"name": string,"note"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "capacity"?: number | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"name"?: string,"note"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rooms_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"schedule_overrides": {
                  Row: {
                    "centre_id": string,"class_id": string | null,"conflicts": NonNullable<Json>,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"reason": string,"session_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id"?: string | null,"conflicts": NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"reason": string,"session_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string | null,"conflicts"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"reason"?: string,"session_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "schedule_overrides_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedule_overrides_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedule_overrides_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"sessions": {
                  Row: {
                    "centre_id": string,"class_id": string,"created_at": string,"created_by": string | null,"date": string,"deleted_at": string | null,"end_time": string,"id": string,"kind": string,"note": string | null,"room_id": string | null,"start_time": string,"status": string,"substitute_id": string | null,"topic": string | null,"tutor_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"date": string,"deleted_at"?: string | null,"end_time"?: string,"id"?: string,"kind"?: string,"note"?: string | null,"room_id"?: string | null,"start_time"?: string,"status"?: string,"substitute_id"?: string | null,"topic"?: string | null,"tutor_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"date"?: string,"deleted_at"?: string | null,"end_time"?: string,"id"?: string,"kind"?: string,"note"?: string | null,"room_id"?: string | null,"start_time"?: string,"status"?: string,"substitute_id"?: string | null,"topic"?: string | null,"tutor_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sessions_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_substitute_id_fkey"
      columns: ["substitute_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "sessions_substitute_id_fkey"
      columns: ["substitute_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "sessions_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"speaking_sessions": {
                  Row: {
                    "centre_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"ended_at": string | null,"free_tier": boolean,"id": string,"language": string,"level": Database["public"]['Enums']["level_code"],"profile_id": string,"score": number | null,"started_at": string,"status": string,"summary": Json | null,"target_minutes": number,"topic": string,"topic_item_id": string | null,"turns": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"ended_at"?: string | null,"free_tier"?: boolean,"id"?: string,"language"?: string,"level": Database["public"]['Enums']["level_code"],"profile_id": string,"score"?: number | null,"started_at"?: string,"status"?: string,"summary"?: Json | null,"target_minutes"?: number,"topic": string,"topic_item_id"?: string | null,"turns"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"ended_at"?: string | null,"free_tier"?: boolean,"id"?: string,"language"?: string,"level"?: Database["public"]['Enums']["level_code"],"profile_id"?: string,"score"?: number | null,"started_at"?: string,"status"?: string,"summary"?: Json | null,"target_minutes"?: number,"topic"?: string,"topic_item_id"?: string | null,"turns"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "speaking_sessions_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "speaking_sessions_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "speaking_sessions_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "speaking_sessions_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "speaking_sessions_topic_item_id_fkey"
      columns: ["topic_item_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "speaking_sessions_topic_item_id_fkey"
      columns: ["topic_item_id"]
isOneToOne: false
      referencedRelation: "learning_content"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_absences": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"date_from": string,"date_to": string,"deleted_at": string | null,"end_time": string | null,"id": string,"profile_id": string,"reason": string | null,"start_time": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"date_from": string,"date_to": string,"deleted_at"?: string | null,"end_time"?: string | null,"id"?: string,"profile_id": string,"reason"?: string | null,"start_time"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"date_from"?: string,"date_to"?: string,"deleted_at"?: string | null,"end_time"?: string | null,"id"?: string,"profile_id"?: string,"reason"?: string | null,"start_time"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_absences_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_absences_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "staff_absences_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_availability": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"end_time": string,"id": string,"profile_id": string,"start_time": string,"updated_at": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_time": string,"id"?: string,"profile_id": string,"start_time": string,"updated_at"?: string,"weekday": number
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_time"?: string,"id"?: string,"profile_id"?: string,"start_time"?: string,"updated_at"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_availability_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_availability_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "staff_availability_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_contract_templates": {
                  Row: {
                    "body": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_contract_templates_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: true
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_contracts": {
                  Row: {
                    "body": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"membership_id": string,"pdf_path": string | null,"profile_id": string,"signed_on": string | null,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"membership_id": string,"pdf_path"?: string | null,"profile_id": string,"signed_on"?: string | null,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"membership_id"?: string,"pdf_path"?: string | null,"profile_id"?: string,"signed_on"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_contracts_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_contracts_membership_id_fkey"
      columns: ["membership_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_contracts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "staff_contracts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_details": {
                  Row: {
                    "address": string | null,"centre_id": string,"city": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"emergency_name": string | null,"emergency_phone": string | null,"id": string,"id_number": string | null,"membership_id": string,"nationality": string | null,"profile_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"centre_id": string,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"emergency_name"?: string | null,"emergency_phone"?: string | null,"id"?: string,"id_number"?: string | null,"membership_id": string,"nationality"?: string | null,"profile_id": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"centre_id"?: string,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"emergency_name"?: string | null,"emergency_phone"?: string | null,"id"?: string,"id_number"?: string | null,"membership_id"?: string,"nationality"?: string | null,"profile_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_details_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_details_membership_id_fkey"
      columns: ["membership_id"]
isOneToOne: true
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_details_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "staff_details_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_employment": {
                  Row: {
                    "centre_id": string,"contract_type": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"end_date": string | null,"id": string,"job_title": string | null,"membership_id": string,"monthly_salary": number | null,"notes": string | null,"pay_type": string,"profile_id": string,"start_date": string | null,"updated_at": string,"weekly_hours": number | null,"work_time": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"contract_type"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date"?: string | null,"id"?: string,"job_title"?: string | null,"membership_id": string,"monthly_salary"?: number | null,"notes"?: string | null,"pay_type"?: string,"profile_id": string,"start_date"?: string | null,"updated_at"?: string,"weekly_hours"?: number | null,"work_time"?: string
                  }
                  Update: {
                    "centre_id"?: string,"contract_type"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date"?: string | null,"id"?: string,"job_title"?: string | null,"membership_id"?: string,"monthly_salary"?: number | null,"notes"?: string | null,"pay_type"?: string,"profile_id"?: string,"start_date"?: string | null,"updated_at"?: string,"weekly_hours"?: number | null,"work_time"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_employment_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_employment_membership_id_fkey"
      columns: ["membership_id"]
isOneToOne: true
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_employment_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "staff_employment_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"student_details": {
                  Row: {
                    "address": string | null,"centre_id": string,"city": string | null,"contact_name": string | null,"contact_phone": string | null,"contact_relation": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"goal": string | null,"goal_note": string | null,"id_number": string | null,"id_type": string | null,"membership_id": string,"notes": string | null,"occupation": string | null,"school_or_employer": string | null,"secondary_contact_name": string | null,"secondary_contact_phone": string | null,"secondary_contact_relation": string | null,"source": string | null,"student_id": string,"target_date": string | null,"target_level": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"centre_id": string,"city"?: string | null,"contact_name"?: string | null,"contact_phone"?: string | null,"contact_relation"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"goal"?: string | null,"goal_note"?: string | null,"id_number"?: string | null,"id_type"?: string | null,"membership_id": string,"notes"?: string | null,"occupation"?: string | null,"school_or_employer"?: string | null,"secondary_contact_name"?: string | null,"secondary_contact_phone"?: string | null,"secondary_contact_relation"?: string | null,"source"?: string | null,"student_id": string,"target_date"?: string | null,"target_level"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"centre_id"?: string,"city"?: string | null,"contact_name"?: string | null,"contact_phone"?: string | null,"contact_relation"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"goal"?: string | null,"goal_note"?: string | null,"id_number"?: string | null,"id_type"?: string | null,"membership_id"?: string,"notes"?: string | null,"occupation"?: string | null,"school_or_employer"?: string | null,"secondary_contact_name"?: string | null,"secondary_contact_phone"?: string | null,"secondary_contact_relation"?: string | null,"source"?: string | null,"student_id"?: string,"target_date"?: string | null,"target_level"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_details_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_details_membership_id_fkey"
      columns: ["membership_id"]
isOneToOne: true
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_details_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "student_details_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"student_transfers": {
                  Row: {
                    "centre_id": string,"closed_enrolments": (string)[],"created_at": string,"created_by": string | null,"deleted_at": string | null,"from_centre_id": string,"id": string,"open_balance": number,"reason": string,"student_id": string,"to_enrolment_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"closed_enrolments"?: (string)[],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"from_centre_id": string,"id"?: string,"open_balance"?: number,"reason": string,"student_id": string,"to_enrolment_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"closed_enrolments"?: (string)[],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"from_centre_id"?: string,"id"?: string,"open_balance"?: number,"reason"?: string,"student_id"?: string,"to_enrolment_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_transfers_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_transfers_from_centre_id_fkey"
      columns: ["from_centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_transfers_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "student_transfers_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_transfers_to_enrolment_id_fkey"
      columns: ["to_enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    }
                  ]
                },"submissions": {
                  Row: {
                    "ai_feedback": Json | null,"ai_score": number | null,"answers": Json | null,"assignment_id": string,"attempts": number,"audio_path": string | null,"auto_details": Json | null,"auto_score": number | null,"centre_id": string,"content_attempt_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"files": (string)[],"graded_at": string | null,"graded_by": string | null,"graded_in_class": boolean,"id": string,"late": boolean,"status": string,"student_id": string,"submitted_at": string | null,"teacher_feedback": string | null,"teacher_feedback_audio_path": string | null,"teacher_score": number | null,"text": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_feedback"?: Json | null,"ai_score"?: number | null,"answers"?: Json | null,"assignment_id": string,"attempts"?: number,"audio_path"?: string | null,"auto_details"?: Json | null,"auto_score"?: number | null,"centre_id": string,"content_attempt_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"files"?: (string)[],"graded_at"?: string | null,"graded_by"?: string | null,"graded_in_class"?: boolean,"id"?: string,"late"?: boolean,"status"?: string,"student_id": string,"submitted_at"?: string | null,"teacher_feedback"?: string | null,"teacher_feedback_audio_path"?: string | null,"teacher_score"?: number | null,"text"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "ai_feedback"?: Json | null,"ai_score"?: number | null,"answers"?: Json | null,"assignment_id"?: string,"attempts"?: number,"audio_path"?: string | null,"auto_details"?: Json | null,"auto_score"?: number | null,"centre_id"?: string,"content_attempt_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"files"?: (string)[],"graded_at"?: string | null,"graded_by"?: string | null,"graded_in_class"?: boolean,"id"?: string,"late"?: boolean,"status"?: string,"student_id"?: string,"submitted_at"?: string | null,"teacher_feedback"?: string | null,"teacher_feedback_audio_path"?: string | null,"teacher_score"?: number | null,"text"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submissions_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_content_attempt_id_fkey"
      columns: ["content_attempt_id"]
isOneToOne: false
      referencedRelation: "content_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_graded_by_fkey"
      columns: ["graded_by"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "submissions_graded_by_fkey"
      columns: ["graded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "submissions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"subscription_payments": {
                  Row: {
                    "amount": number,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"method": string,"months": number,"note": string | null,"period_end": string,"period_start": string,"plan_id": string,"reference": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"method"?: string,"months": number,"note"?: string | null,"period_end": string,"period_start": string,"plan_id": string,"reference"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"method"?: string,"months"?: number,"note"?: string | null,"period_end"?: string,"period_start"?: string,"plan_id"?: string,"reference"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscription_payments_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscription_payments_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"support_messages": {
                  Row: {
                    "author_id": string,"body": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"from_platform": boolean,"id": string,"internal": boolean,"ticket_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"from_platform"?: boolean,"id"?: string,"internal"?: boolean,"ticket_id": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"from_platform"?: boolean,"id"?: string,"internal"?: boolean,"ticket_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "support_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_messages_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_messages_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "support_tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"support_tickets": {
                  Row: {
                    "assignee_id": string | null,"category": string,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"last_from_platform": boolean,"last_message_at": string,"number": number,"priority": string,"requester_id": string,"status": string,"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignee_id"?: string | null,"category"?: string,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"last_from_platform"?: boolean,"last_message_at"?: string,"number"?: never,"priority"?: string,"requester_id": string,"status"?: string,"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "assignee_id"?: string | null,"category"?: string,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"last_from_platform"?: boolean,"last_message_at"?: string,"number"?: never,"priority"?: string,"requester_id"?: string,"status"?: string,"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_tickets_assignee_id_fkey"
      columns: ["assignee_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "support_tickets_assignee_id_fkey"
      columns: ["assignee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "support_tickets_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"system_events": {
                  Row: {
                    "centre_id": string | null,"created_at": string,"id": number,"kind": string,"payload": NonNullable<Json>,"resolved": boolean,"severity": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id"?: string | null,"created_at"?: string,"id"?: never,"kind": string,"payload"?: NonNullable<Json>,"resolved"?: boolean,"severity"?: string
                  }
                  Update: {
                    "centre_id"?: string | null,"created_at"?: string,"id"?: never,"kind"?: string,"payload"?: NonNullable<Json>,"resolved"?: boolean,"severity"?: string
                  }
                  Relationships: [
                    
                  ]
                },"target_exams": {
                  Row: {
                    "created_at": string,"created_by": string | null,"level": Database["public"]['Enums']["level_code"] | null,"official_exam_session_id": string | null,"profile_id": string,"target_date": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"level"?: Database["public"]['Enums']["level_code"] | null,"official_exam_session_id"?: string | null,"profile_id": string,"target_date"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"level"?: Database["public"]['Enums']["level_code"] | null,"official_exam_session_id"?: string | null,"profile_id"?: string,"target_date"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "target_exams_official_exam_session_id_fkey"
      columns: ["official_exam_session_id"]
isOneToOne: false
      referencedRelation: "official_exam_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "target_exams_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "target_exams_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teacher_rates": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"kind": string,"rate_per_hour": number,"teacher_id": string,"updated_at": string,"valid_from": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"rate_per_hour": number,"teacher_id": string,"updated_at"?: string,"valid_from"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"rate_per_hour"?: number,"teacher_id"?: string,"updated_at"?: string,"valid_from"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teacher_rates_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teacher_rates_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "teacher_rates_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"textbook_exercises": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"instructions": string | null,"kind": string,"lesson_id": string,"number": string,"options": (string)[],"page": number | null,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"instructions"?: string | null,"kind"?: string,"lesson_id": string,"number": string,"options"?: (string)[],"page"?: number | null,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"instructions"?: string | null,"kind"?: string,"lesson_id"?: string,"number"?: string,"options"?: (string)[],"page"?: number | null,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "textbook_exercises_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "textbook_exercises_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "textbook_lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"textbook_keys": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"exercise_id": string,"id": string,"items": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exercise_id": string,"id"?: string,"items"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exercise_id"?: string,"id"?: string,"items"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "textbook_keys_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "textbook_keys_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "textbook_exercises"
      referencedColumns: ["id"]
    }
                  ]
                },"textbook_lessons": {
                  Row: {
                    "audio_path": string | null,"centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"no": number,"textbook_id": string,"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audio_path"?: string | null,"centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"no": number,"textbook_id": string,"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "audio_path"?: string | null,"centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"no"?: number,"textbook_id"?: string,"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "textbook_lessons_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "textbook_lessons_textbook_id_fkey"
      columns: ["textbook_id"]
isOneToOne: false
      referencedRelation: "textbooks"
      referencedColumns: ["id"]
    }
                  ]
                },"textbooks": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"isbn": string | null,"language": string | null,"level_id": string | null,"note": string | null,"publisher": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"isbn"?: string | null,"language"?: string | null,"level_id"?: string | null,"note"?: string | null,"publisher"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"isbn"?: string | null,"language"?: string | null,"level_id"?: string | null,"note"?: string | null,"publisher"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "textbooks_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "textbooks_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "textbooks_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"till_closings": {
                  Row: {
                    "centre_id": string,"counted_cash": number,"created_at": string,"created_by": string | null,"day": string,"deleted_at": string | null,"difference": number | null,"expected_cash": number,"id": string,"note": string | null,"staff_id": string,"totals": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"counted_cash": number,"created_at"?: string,"created_by"?: string | null,"day": string,"deleted_at"?: string | null,"difference"?: never,"expected_cash": number,"id"?: string,"note"?: string | null,"staff_id": string,"totals"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "centre_id"?: string,"counted_cash"?: number,"created_at"?: string,"created_by"?: string | null,"day"?: string,"deleted_at"?: string | null,"difference"?: never,"expected_cash"?: number,"id"?: string,"note"?: string | null,"staff_id"?: string,"totals"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "till_closings_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "till_closings_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "till_closings_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"time_slots": {
                  Row: {
                    "centre_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"end_time": string,"id": string,"name": string,"start_time": string,"updated_at": string,"weekdays": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "centre_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_time": string,"id"?: string,"name": string,"start_time": string,"updated_at"?: string,"weekdays": (number)[]
                  }
                  Update: {
                    "centre_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_time"?: string,"id"?: string,"name"?: string,"start_time"?: string,"updated_at"?: string,"weekdays"?: (number)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "time_slots_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"wallet_entries": {
                  Row: {
                    "amount": number,"centre_id": string,"commission_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"fee_checkout_id": string | null,"id": string,"kind": string,"note": string | null,"payout_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"centre_id": string,"commission_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_checkout_id"?: string | null,"id"?: string,"kind": string,"note"?: string | null,"payout_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"centre_id"?: string,"commission_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_checkout_id"?: string | null,"id"?: string,"kind"?: string,"note"?: string | null,"payout_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wallet_entries_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wallet_entries_commission_id_fkey"
      columns: ["commission_id"]
isOneToOne: false
      referencedRelation: "commissions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wallet_entries_fee_checkout_fk"
      columns: ["fee_checkout_id"]
isOneToOne: false
      referencedRelation: "fee_checkouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wallet_entries_payout_fk"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "payouts"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "centre_students": {
                  Row: {
                    "avatar_path": string | null,"centre_id": string | null,"classes": string | null,"date_of_birth": string | null,"email": string | null,"full_name": string,"member_since": string,"phone": string | null,"status": Database["public"]['Enums']["membership_status"],"student_id": string,"student_number": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "memberships_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"certificate_list": {
                  Row: {
                    "centre_id": string,"class_id": string | null,"class_name": string | null,"created_at": string,"data": NonNullable<Json>,"id": string,"issued_at": string | null,"language": string,"level": string | null,"level_key": string,"number": string,"pdf_path": string | null,"replaced_by": string | null,"revoked_reason": string | null,"status": string,"student_id": string,"student_name": string,"verification_token": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "certificates_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "certificates_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "certificate_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "certificates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "certificates_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"exam_results_flags": {
                  Row: {
                    "centre_exam_id": string | null,"centre_id": string,"certificate_date": string | null,"certificate_photo_path": string | null,"certificate_valid_until": string | null,"certificate_validity": string | null,"created_at": string,"created_by": string | null,"date": string,"deleted_at": string | null,"exam_kind": string,"format": string | null,"has_low_module": boolean | null,"horen": number | null,"horen_pct": number | null,"id": string,"language": string,"lesen": number | null,"lesen_pct": number | null,"level": Database["public"]['Enums']["level_code"] | null,"level_key": string | null,"low_modules": (string)[] | null,"max_points_per_module": number,"module_max": Json | null,"official_exam_session_id": string | null,"passed": boolean | null,"provider": string | null,"schreiben": number | null,"schreiben_pct": number | null,"sprechen": number | null,"sprechen_pct": number | null,"student_id": string,"total": number | null,"total_pct": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "exam_results_centre_exam_id_fkey"
      columns: ["centre_exam_id"]
isOneToOne: false
      referencedRelation: "centre_exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_results_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_results_language_fkey"
      columns: ["language"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "exam_results_official_exam_session_id_fkey"
      columns: ["official_exam_session_id"]
isOneToOne: false
      referencedRelation: "official_exam_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "exam_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_balances": {
                  Row: {
                    "amount": number,"balance": number | null,"centre_id": string,"days_late": number | null,"due_date": string,"enrolment_id": string | null,"fee_id": string,"label": string | null,"overdue": boolean | null,"paid": number,"status": string | null,"student_id": string,"type": Database["public"]['Enums']["fee_type"]
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "fees_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fees_enrolment_id_fkey"
      columns: ["enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fees_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "fees_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"learning_content": {
                  Row: {
                    "audio_path": string | null,"body": NonNullable<Json>,"book_ref": string | null,"centre_id": string | null,"created_by": string | null,"id": string,"is_free_sample": boolean,"kind": string,"level": Database["public"]['Enums']["level_code"],"scope": string,"skill": Database["public"]['Enums']["skill"],"sort": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                           "audio_path"?: string | null,"body"?: Json | null,"book_ref"?: string | null,"centre_id"?: string | null,"created_by"?: string | null,"id"?: string | null,"is_free_sample"?: boolean | null,"kind"?: string | null,"level"?: Database["public"]['Enums']["level_code"] | null,"scope"?: string | null,"skill"?: Database["public"]['Enums']["skill"] | null,"sort"?: number | null,"title"?: string | null,"updated_at"?: string | null
                         }
                        Update: {
                           "audio_path"?: string | null,"body"?: Json | null,"book_ref"?: string | null,"centre_id"?: string | null,"created_by"?: string | null,"id"?: string | null,"is_free_sample"?: boolean | null,"kind"?: string | null,"level"?: Database["public"]['Enums']["level_code"] | null,"scope"?: string | null,"skill"?: Database["public"]['Enums']["skill"] | null,"sort"?: number | null,"title"?: string | null,"updated_at"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "content_items_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    }
                  ]
                },"student_balances": {
                  Row: {
                    "balance": number | null,"centre_id": string,"oldest_overdue_date": string | null,"overdue_amount": number,"overdue_fees": number,"student_id": string,"total_due": number | null,"total_paid": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "fees_centre_id_fkey"
      columns: ["centre_id"]
isOneToOne: false
      referencedRelation: "centres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fees_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "centre_students"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "fees_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "add_absence":
{ Args: { "p_centre": string,"p_end"?: string,"p_from": string,"p_profile"?: string,"p_reason"?: string,"p_start"?: string,"p_to": string }; Returns: Json
                           },
"add_case_document":
{ Args: { "p_case": string,"p_label": string,"p_required"?: boolean }; Returns: string
                           },
"add_case_note":
{ Args: { "p_body": string,"p_case": string }; Returns: string
                           },
"add_fee":
{ Args: { "p_amount": number,"p_centre": string,"p_due_date"?: string,"p_enrolment"?: string,"p_label"?: string,"p_student": string,"p_type": Database["public"]['Enums']["fee_type"] }; Returns: string
                           },
"add_mistakes":
{ Args: { "p_centre": string,"p_items": Json,"p_language"?: string,"p_level": Database["public"]['Enums']["level_code"],"p_profile": string,"p_source": string }; Returns: number
                           },
"add_payout_account":
{ Args: { "p_centre": string,"p_holder_name": string,"p_operator": string,"p_phone": string,"p_verified_name"?: string }; Returns: Json
                           },
"add_planned_session":
{ Args: { "p_class": string,"p_date": string,"p_end": string,"p_room"?: string,"p_start": string }; Returns: Json
                           },
"add_prior_certificate":
{ Args: { "p_centre": string,"p_date": string,"p_level": Database["public"]['Enums']["level_code"],"p_provider": string,"p_student": string }; Returns: string
                           },
"add_staff":
{ Args: { "p_centre": string,"p_email"?: string,"p_employment"?: Json,"p_full_name": string,"p_phone"?: string,"p_role": string }; Returns: string
                           },
"add_staff_confirmed":
{ Args: { "p_centre": string,"p_confirmed_profile"?: string,"p_email"?: string,"p_employment"?: Json,"p_full_name": string,"p_phone"?: string,"p_role": string }; Returns: Json
                           },
"add_to_waitlist":
{ Args: { "p_centre": string,"p_class"?: string,"p_level": string,"p_name"?: string,"p_note"?: string,"p_phone"?: string,"p_student"?: string }; Returns: Json
                           },
"adjust_fee":
{ Args: { "p_amount"?: number,"p_due_date"?: string,"p_fee": string,"p_reason"?: string }; Returns: Json
                           },
"admin_add_book_media":
{ Args: { "p": Json,"p_book": string }; Returns: string
                           },
"admin_add_org_head":
{ Args: { "p_confirmed"?: string,"p_email"?: string,"p_full_name": string,"p_org": string,"p_phone"?: string }; Returns: string
                           },
"admin_add_owner":
{ Args: { "p_centre": string,"p_confirmed"?: string,"p_email"?: string,"p_full_name": string,"p_kind"?: string,"p_phone"?: string,"p_replace"?: boolean,"p_replaces"?: string }; Returns: string
                           },
"admin_assign_book":
{ Args: { "p_active"?: boolean,"p_book": string,"p_centre": string,"p_level": string }; Returns: string
                           },
"admin_book_detail":
{ Args: { "p_book": string }; Returns: Json
                           },
"admin_book_page":
{ Args: { "p_book": string,"p_page": number }; Returns: Json
                           },
"admin_books":
{ Args: Record<PropertyKey, never>; Returns: Json[]
                           },
"admin_broadcast":
{ Args: { "p_audience"?: string,"p_body": string,"p_centres"?: (string)[],"p_title": string }; Returns: number
                           },
"admin_centre_detail":
{ Args: { "p_centre": string,"p_reason": string }; Returns: Json
                           },
"admin_centres":
{ Args: { "p_include_deleted"?: boolean }; Returns: Json
                           },
"admin_contact_preview":
{ Args: { "p_email"?: string,"p_phone"?: string }; Returns: Json
                           },
"admin_create_branch":
{ Args: { "p_city": string,"p_contact"?: Json,"p_details"?: Json,"p_manager": Json,"p_name": string,"p_org": string,"p_source"?: string }; Returns: string
                           },
"admin_create_centre":
{ Args: { "p_city": string,"p_commission"?: Json,"p_confirmed"?: string,"p_contact"?: Json,"p_languages"?: (string)[],"p_limits"?: Json,"p_name": string,"p_owner_email"?: string,"p_owner_name": string,"p_owner_phone"?: string }; Returns: string
                           },
"admin_delete_book_item":
{ Args: { "p_id": string,"p_kind": string }; Returns: undefined
                           },
"admin_delete_plan":
{ Args: { "p_move_to"?: string,"p_plan": string }; Returns: number
                           },
"admin_duplicate_contacts":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_import_book":
{ Args: { "p_book": string,"p_data": Json }; Returns: Json
                           },
"admin_onboard_centre":
{ Args: { "p": Json }; Returns: Json
                           },
"admin_organisations":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_plans":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_platform_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_record_materials_payment":
{ Args: { "p_amount": number,"p_centre": string,"p_method"?: string,"p_month": string,"p_note"?: string,"p_reference"?: string }; Returns: string
                           },
"admin_record_subscription":
{ Args: { "p_amount": number,"p_centre": string,"p_method"?: string,"p_months": number,"p_note"?: string,"p_plan": string,"p_reference"?: string }; Returns: Json
                           },
"admin_remove_org_head":
{ Args: { "p_member": string }; Returns: undefined
                           },
"admin_revoke_sessions":
{ Args: { "p_profile": string,"p_reason"?: string }; Returns: number
                           },
"admin_save_book":
{ Args: { "p": Json }; Returns: string
                           },
"admin_save_book_exercise":
{ Args: { "p_answers"?: Json,"p_book": string,"p_item": Json,"p_page": number }; Returns: string
                           },
"admin_save_book_page":
{ Args: { "p": Json,"p_book": string,"p_page": number }; Returns: string
                           },
"admin_save_organisation":
{ Args: { "p": Json }; Returns: string
                           },
"admin_save_plan":
{ Args: { "p": Json }; Returns: string
                           },
"admin_save_team_member":
{ Args: { "p_confirmed"?: string,"p_email"?: string,"p_full_name": string,"p_permissions"?: Json,"p_phone"?: string,"p_role": string }; Returns: Json
                           },
"admin_search_users":
{ Args: { "p_limit"?: number,"p_query": string }; Returns: Json
                           },
"admin_set_branch_right":
{ Args: { "p_centre": string,"p_enabled": boolean }; Returns: undefined
                           },
"admin_set_centre_languages":
{ Args: { "p_centre": string,"p_languages": (string)[] }; Returns: (string)[]
                           },
"admin_set_centre_modules":
{ Args: { "p_centre": string,"p_materials_model"?: string,"p_modules": Json,"p_reason"?: string,"p_wholesale_price"?: number }; Returns: Json
                           },
"admin_set_centre_organisation":
{ Args: { "p_centre": string,"p_org": string }; Returns: undefined
                           },
"admin_set_centre_plan":
{ Args: { "p_centre": string,"p_overrides"?: Json,"p_plan": string,"p_until"?: string }; Returns: undefined
                           },
"admin_set_centre_status":
{ Args: { "p_centre": string,"p_reason"?: string,"p_status": string }; Returns: undefined
                           },
"admin_set_headquarters":
{ Args: { "p_centre": string,"p_org": string }; Returns: undefined
                           },
"admin_set_membership_status":
{ Args: { "p_membership": string,"p_reason"?: string,"p_status": string }; Returns: undefined
                           },
"admin_set_owner_kind":
{ Args: { "p_kind": string,"p_membership": string }; Returns: undefined
                           },
"admin_subscriptions":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_support_tickets":
{ Args: { "p_status"?: string }; Returns: Json
                           },
"admin_support_update":
{ Args: { "p_assignee"?: string,"p_priority"?: string,"p_status"?: string,"p_ticket": string }; Returns: undefined
                           },
"admin_team":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_update_centre":
{ Args: { "p_centre": string,"p_patch": Json }; Returns: undefined
                           },
"admin_update_team_member":
{ Args: { "p_membership": string,"p_permissions"?: Json,"p_remove"?: boolean,"p_role"?: string,"p_status"?: string }; Returns: undefined
                           },
"allocate_passes":
{ Args: { "p_class"?: string,"p_level": string,"p_students"?: (string)[] }; Returns: Json
                           },
"apply_centre_preset":
{ Args: { "p_centre": string,"p_config"?: Json,"p_modules"?: Json,"p_preset": string }; Returns: Json
                           },
"apply_fee_plan":
{ Args: { "p_enrolment": string,"p_overrides"?: Json,"p_plan": string,"p_reason"?: string }; Returns: Json
                           },
"approve_certificate":
{ Args: { "p_id": string }; Returns: Json
                           },
"approve_certificates":
{ Args: { "p_ids": (string)[] }; Returns: Json
                           },
"assessment_sheet":
{ Args: { "p_id": string }; Returns: Json
                           },
"assessment_templates":
{ Args: { "p_lessons"?: number }; Returns: Json
                           },
"assign_class_teacher":
{ Args: { "p_class": string,"p_expected_teacher"?: string,"p_reason"?: string,"p_teacher": string }; Returns: Json
                           },
"assign_tutor":
{ Args: { "p_class": string,"p_tutor": string }; Returns: string
                           },
"assignable_exercises":
{ Args: { "p_class": string }; Returns: Json[]
                           },
"assignment_content":
{ Args: { "p_assignment": string }; Returns: Json
                           },
"assignment_overview":
{ Args: { "p_assignment": string }; Returns: Json
                           },
"assignment_stats":
{ Args: { "p_class"?: string }; Returns: Json[]
                           },
"audit_log_page":
{ Args: { "p_action"?: string,"p_actor"?: string,"p_centre": string,"p_from"?: string,"p_limit"?: number,"p_offset"?: number,"p_reason"?: string,"p_table"?: string,"p_to"?: string }; Returns: Json
                           },
"availability_overview":
{ Args: { "p_centre": string,"p_week_start"?: string }; Returns: Json
                           },
"available_resources":
{ Args: { "p_centre": string,"p_date": string,"p_end": string,"p_start": string }; Returns: Json
                           },
"book_homework":
{ Args: { "p_assignment": string }; Returns: Json
                           },
"book_page":
{ Args: { "p_book": string,"p_page": number }; Returns: Json
                           },
"book_toc":
{ Args: { "p_book": string }; Returns: Json
                           },
"bundle_book_exercises":
{ Args: { "p_class": string,"p_items": (string)[],"p_title": string }; Returns: string
                           },
"can_print_report":
{ Args: { "p_report": string }; Returns: boolean
                           },
"cancel_centre_exam":
{ Args: { "p_exam": string,"p_reason": string }; Returns: undefined
                           },
"cancel_intake_request":
{ Args: { "p_reason"?: string,"p_request": string }; Returns: Json
                           },
"case_file":
{ Args: { "p_case": string }; Returns: Json
                           },
"case_stages_list":
{ Args: { "p_centre": string,"p_kind": string }; Returns: Json
                           },
"centre_branch_right":
{ Args: { "p_centre": string }; Returns: Json
                           },
"centre_config":
{ Args: { "p_centre": string }; Returns: Json
                           },
"centre_has_feature":
{ Args: { "p_centre": string,"p_key": string }; Returns: boolean
                           },
"centre_has_module":
{ Args: { "p_centre": string,"p_key": string }; Returns: boolean
                           },
"centre_languages":
{ Args: { "p_centre": string }; Returns: Json
                           },
"centre_pass_rule":
{ Args: { "p_centre": string }; Returns: Json
                           },
"centre_pass_rule_base":
{ Args: { "p_centre": string }; Returns: Json
                           },
"centre_profile":
{ Args: { "p_centre": string }; Returns: Json
                           },
"centre_trends":
{ Args: { "p_centre": string,"p_months"?: number }; Returns: Json
                           },
"centre_usage":
{ Args: { "p_centre": string }; Returns: Json
                           },
"certificate_print_data":
{ Args: { "p_id": string }; Returns: Json
                           },
"certificate_warnings":
{ Args: { "p_centre"?: string }; Returns: Json[]
                           },
"change_staff_role":
{ Args: { "p_membership": string,"p_role": string }; Returns: undefined
                           },
"check_class_schedule":
{ Args: { "p_centre": string,"p_class": string,"p_end": string,"p_room": string,"p_schedule": Json,"p_start": string,"p_teacher": string }; Returns: Json
                           },
"child_overview":
{ Args: { "p_centre": string,"p_student": string }; Returns: Json
                           },
"claim_my_profile":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"claim_notification_deliveries":
{ Args: { "p_limit"?: number }; Returns: {
              "attempts": number,"body": string,"centre_id": string,"channel": string,"id": string,"profile_id": string,"push_tokens": (string)[],"sender": string,"to_address": string
            }[]
                           },
"class_assessments_list":
{ Args: { "p_class": string }; Returns: Json
                           },
"class_books":
{ Args: { "p_class": string }; Returns: Json[]
                           },
"class_gradebook":
{ Args: { "p_class": string }; Returns: {
              "attendance_rate": number,"full_name": string,"grade_avg_pct": number,"grades": Json,"low_modules": (string)[],"reasons": (string)[],"sessions_counted": number,"struggling": boolean,"student_id": string,"submissions_done": number,"submissions_total": number
            }[]
                           },
"class_leaderboard":
{ Args: { "p_class": string,"p_period"?: string }; Returns: Json
                           },
"class_pass_overview":
{ Args: { "p_class": string }; Returns: Json
                           },
"class_plan":
{ Args: { "p_class": string }; Returns: Json
                           },
"class_readiness":
{ Args: { "p_class": string }; Returns: Json
                           },
"class_reps_list":
{ Args: { "p_class": string }; Returns: Json
                           },
"class_results":
{ Args: { "p_class": string }; Returns: Json
                           },
"class_team":
{ Args: { "p_class": string }; Returns: Json
                           },
"class_tutors_list":
{ Args: { "p_class": string }; Returns: Json
                           },
"close_absence_alert":
{ Args: { "p_alert": string,"p_note"?: string }; Returns: undefined
                           },
"close_till":
{ Args: { "p_centre": string,"p_counted_cash": number,"p_day"?: string,"p_note"?: string }; Returns: Json
                           },
"complete_desk_task":
{ Args: { "p_cancel"?: boolean,"p_result_note"?: string,"p_task": string }; Returns: undefined
                           },
"complete_notification_delivery":
{ Args: { "p_error"?: string,"p_id": string,"p_ok": boolean,"p_provider": string,"p_provider_ref"?: string }; Returns: string
                           },
"confirm_app_pass_payment":
{ Args: { "p_provider": string,"p_provider_ref": string,"p_status": Database["public"]['Enums']["provider_status"] }; Returns: Json
                           },
"confirm_attendance_draft":
{ Args: { "p_draft": string,"p_rows"?: Json }; Returns: Json
                           },
"confirm_auto_scores":
{ Args: { "p_assignment": string }; Returns: number
                           },
"confirm_fee_checkout":
{ Args: { "p_provider": string,"p_provider_ref": string,"p_status": Database["public"]['Enums']["provider_status"] }; Returns: Json
                           },
"confirm_payout":
{ Args: { "p_error"?: string,"p_provider": string,"p_provider_ref": string,"p_status": Database["public"]['Enums']["provider_status"] }; Returns: Json
                           },
"confirm_plan_checkout":
{ Args: { "p_provider": string,"p_provider_ref": string,"p_status": string }; Returns: Json
                           },
"confirm_promotion":
{ Args: { "p_enrolment": string,"p_next_class"?: string }; Returns: Json
                           },
"create_book_homework":
{ Args: { "p_class": string,"p_due"?: string,"p_exercises": (string)[],"p_instructions"?: string,"p_title"?: string }; Returns: Json
                           },
"create_class":
{ Args: { "p_centre": string,"p_class": Json,"p_reason"?: string }; Returns: Json
                           },
"create_payroll":
{ Args: { "p_centre": string,"p_deductions"?: Json,"p_from": string,"p_to": string }; Returns: Json
                           },
"create_student":
{ Args: { "p_centre": string,"p_class_id"?: string,"p_create_fees"?: boolean,"p_date_of_birth"?: string,"p_email"?: string,"p_full_name": string,"p_gender"?: string,"p_phone"?: string,"p_place_of_birth"?: string }; Returns: string
                           },
"decide_after_fail":
{ Args: { "p_choice": string,"p_class"?: string,"p_date"?: string,"p_enrolment": string }; Returns: Json
                           },
"delete_staff_contract":
{ Args: { "p_id": string }; Returns: undefined
                           },
"director_dashboard":
{ Args: { "p_centre": string,"p_day"?: string }; Returns: Json
                           },
"discard_report":
{ Args: { "p_report": string }; Returns: undefined
                           },
"enrol_student":
{ Args: { "p_class": string,"p_create_fees"?: boolean,"p_student": string }; Returns: string
                           },
"ensure_cefr_levels":
{ Args: { "p_centre": string }; Returns: number
                           },
"exam_overview":
{ Args: { "p_exam": string }; Returns: Json
                           },
"exercise_catalogue":
{ Args: { "p_centre"?: string,"p_language"?: string,"p_level"?: Database["public"]['Enums']["level_code"] }; Returns: Json
                           },
"finalize_payroll":
{ Args: { "p_centre": string,"p_from": string,"p_to": string }; Returns: number
                           },
"finance_month":
{ Args: { "p_centre": string,"p_month"?: string }; Returns: Json
                           },
"finish_mock_exam":
{ Args: { "p_attempt": string }; Returns: Json
                           },
"front_desk_dashboard":
{ Args: { "p_centre": string }; Returns: Json
                           },
"generate_class_assessments":
{ Args: { "p_class": string }; Returns: Json
                           },
"generate_class_reports":
{ Args: { "p_class": string,"p_label"?: string }; Returns: Json
                           },
"generate_sessions":
{ Args: { "p_class": string,"p_from"?: string,"p_to"?: string }; Returns: number
                           },
"grade_in_class":
{ Args: { "p_assignment": string,"p_rows": Json }; Returns: number
                           },
"grade_sheet":
{ Args: { "p_assessment"?: string,"p_class": string }; Returns: Json
                           },
"grade_sheet_base":
{ Args: { "p_assessment"?: string,"p_class": string }; Returns: Json
                           },
"grade_submission":
{ Args: { "p_audio_path"?: string,"p_feedback"?: string,"p_score": number,"p_submission": string }; Returns: undefined
                           },
"import_assessment_scores":
{ Args: { "p_assignment": string,"p_id": string }; Returns: Json
                           },
"import_rows":
{ Args: { "p_centre": string,"p_dry_run"?: boolean,"p_kind": string,"p_rows": Json }; Returns: Json
                           },
"import_textbook_keys":
{ Args: { "p_rows": Json,"p_textbook": string }; Returns: Json
                           },
"import_textbook_plan":
{ Args: { "p_class": string,"p_minutes_per_lesson": number,"p_textbook": string }; Returns: number
                           },
"ingest_exam_fetch":
{ Args: { "p_error"?: string,"p_sessions": Json,"p_source": string }; Returns: Json
                           },
"intake_register":
{ Args: { "p_class": string,"p_create_fees"?: boolean,"p_note"?: string,"p_student": string }; Returns: Json
                           },
"invite_guardian":
{ Args: { "p_centre": string,"p_email"?: string,"p_full_name": string,"p_phone": string,"p_relation"?: string,"p_sees_finance"?: boolean,"p_student": string }; Returns: Json
                           },
"invite_staff":
{ Args: { "p_centre": string,"p_email"?: string,"p_full_name": string,"p_phone"?: string,"p_role": string }; Returns: string
                           },
"issue_class_certificates":
{ Args: { "p_class": string }; Returns: Json
                           },
"issue_class_reports":
{ Args: { "p_class": string,"p_period_key"?: string }; Returns: Json
                           },
"issue_reports":
{ Args: { "p_ids": (string)[] }; Returns: Json
                           },
"learner_signup_options":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"learner_stats":
{ Args: { "p_class": string,"p_student": string }; Returns: Json
                           },
"learning_catalogue":
{ Args: { "p_centre"?: string,"p_language"?: string,"p_level": Database["public"]['Enums']["level_code"] }; Returns: Json
                           },
"level_assessment_plan":
{ Args: { "p_level": string }; Returns: Json
                           },
"level_prices":
{ Args: { "p_centre": string }; Returns: Json
                           },
"link_login":
{ Args: { "p_profile": string,"p_user": string }; Returns: undefined
                           },
"list_absence_alerts":
{ Args: { "p_centre": string,"p_limit"?: number,"p_offset"?: number,"p_status"?: string }; Returns: Json
                           },
"list_case_products":
{ Args: { "p_centre": string }; Returns: Json
                           },
"list_cases":
{ Args: { "p_centre": string,"p_kind"?: string,"p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_stage"?: string,"p_status"?: string }; Returns: Json
                           },
"list_class_reports":
{ Args: { "p_class": string }; Returns: Json
                           },
"list_deleted":
{ Args: { "p_centre": string,"p_table": string }; Returns: {
              "data": Json,"deleted_at": string,"id": string
            }[]
                           },
"list_deleted_labeled":
{ Args: { "p_centre": string,"p_limit"?: number,"p_offset"?: number,"p_table": string }; Returns: Json
                           },
"list_desk_tasks":
{ Args: { "p_centre": string,"p_limit"?: number,"p_offset"?: number,"p_status"?: string }; Returns: Json
                           },
"list_fee_plans":
{ Args: { "p_centre": string }; Returns: Json
                           },
"list_notification_templates":
{ Args: { "p_centre": string }; Returns: Json
                           },
"list_textbooks":
{ Args: { "p_centre": string }; Returns: Json
                           },
"log_centre_export":
{ Args: { "p_actor": string,"p_centre": string,"p_counts": Json,"p_format": string }; Returns: undefined
                           },
"log_document_view":
{ Args: { "p_actor": string,"p_centre": string,"p_kind": string,"p_record": string }; Returns: undefined
                           },
"log_login":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"login_access_target":
{ Args: { "p_centre": string,"p_profile": string }; Returns: Json
                           },
"mark_payroll_paid":
{ Args: { "p_entry": string,"p_method": string,"p_reference"?: string }; Returns: Json
                           },
"materials_statement":
{ Args: { "p_centre"?: string,"p_month"?: string }; Returns: Json
                           },
"message_class":
{ Args: { "p_body": string,"p_class": string,"p_include_parents"?: boolean,"p_title": string }; Returns: Json
                           },
"move_class_assessment":
{ Args: { "p_date": string,"p_id": string,"p_reason": string }; Returns: undefined
                           },
"move_session":
{ Args: { "p_date": string,"p_end": string,"p_reason"?: string,"p_room"?: string,"p_session": string,"p_start": string }; Returns: Json
                           },
"my_assessments":
{ Args: { "p_centre": string }; Returns: Json
                           },
"my_availability":
{ Args: { "p_centre": string,"p_profile"?: string }; Returns: Json
                           },
"my_books":
{ Args: { "p_centre": string }; Returns: Json[]
                           },
"my_cases":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_children":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_context":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_gamification":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_intakes":
{ Args: { "p_centre": string,"p_student"?: string }; Returns: Json
                           },
"my_learner_profile":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_notification_prefs":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_plan":
{ Args: { "p_centre": string }; Returns: Json
                           },
"my_rep_sessions":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_reports":
{ Args: { "p_centre": string,"p_student"?: string }; Returns: Json
                           },
"my_rights":
{ Args: { "p_centre": string }; Returns: Json
                           },
"my_schedule":
{ Args: { "p_centre": string,"p_days"?: number,"p_from"?: string,"p_student"?: string }; Returns: Json
                           },
"my_study":
{ Args: { "p_centre": string,"p_student"?: string }; Returns: Json
                           },
"my_target_exam":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"network_share":
{ Args: { "p_apply"?: boolean,"p_org": string,"p_reason"?: string,"p_source": string,"p_targets": (string)[],"p_what": string }; Returns: Json
                           },
"next_receipt_number_admin":
{ Args: { "p_centre": string }; Returns: string
                           },
"notification_delivery_status":
{ Args: { "p_error"?: string,"p_provider": string,"p_provider_ref": string,"p_status": string }; Returns: number
                           },
"notification_log":
{ Args: { "p_centre": string,"p_limit"?: number,"p_offset"?: number,"p_status"?: string }; Returns: Json
                           },
"online_payment_info":
{ Args: { "p_centre": string,"p_student": string }; Returns: Json
                           },
"open_case":
{ Args: { "p_centre": string,"p_product": string,"p_start"?: string,"p_student": string,"p_title"?: string }; Returns: string
                           },
"open_payouts":
{ Args: { "p_limit"?: number,"p_min_age_minutes"?: number,"p_review_hours"?: number }; Returns: Json
                           },
"org_overview":
{ Args: { "p_org": string }; Returns: Json
                           },
"org_remove_branch_manager":
{ Args: { "p_membership": string }; Returns: undefined
                           },
"org_set_branch_manager":
{ Args: { "p_centre": string,"p_confirmed"?: string,"p_email"?: string,"p_full_name": string,"p_phone"?: string,"p_replace"?: boolean,"p_replaces"?: string }; Returns: string
                           },
"overdue_by_class":
{ Args: { "p_centre": string }; Returns: Json
                           },
"overdue_list":
{ Args: { "p_centre": string }; Returns: {
              "balance": number,"classes": string,"days_overdue": number,"full_name": string,"oldest_overdue_date": string,"overdue_amount": number,"phone": string,"student_id": string,"whatsapp_url": string
            }[]
                           },
"overdue_students":
{ Args: { "p_centre": string,"p_class"?: string }; Returns: Json
                           },
"owner_create_branch":
{ Args: { "p_centre": string,"p_city": string,"p_confirmed"?: string,"p_contact"?: Json,"p_manager_email"?: string,"p_manager_name"?: string,"p_manager_phone"?: string,"p_name": string }; Returns: Json
                           },
"owner_dashboard":
{ Args: { "p_centre": string }; Returns: Json
                           },
"payable_staff":
{ Args: { "p_centre": string }; Returns: Json
                           },
"payout_allowed":
{ Args: { "p_centre": string }; Returns: boolean
                           },
"payroll_preview":
{ Args: { "p_centre": string,"p_from": string,"p_to": string }; Returns: Json
                           },
"payslip_data":
{ Args: { "p_id": string }; Returns: Json
                           },
"pending_provider_payments":
{ Args: { "p_limit"?: number,"p_min_age_minutes"?: number }; Returns: Json
                           },
"plan_exam_retake":
{ Args: { "p": Json,"p_exam": string,"p_students"?: (string)[] }; Returns: Json
                           },
"plan_intake":
{ Args: { "p_centre": string,"p_class": Json,"p_reason"?: string }; Returns: Json
                           },
"platform_wallets":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"practice_sheet":
{ Args: { "p_session": string,"p_threshold"?: number }; Returns: Json
                           },
"prepare_class_certificates":
{ Args: { "p_class": string }; Returns: Json
                           },
"preview_notification_template":
{ Args: { "p_body"?: string,"p_centre": string,"p_kind": string,"p_lang": string }; Returns: string
                           },
"promote_to_next":
{ Args: { "p_class"?: string,"p_enrolment": string }; Returns: Json
                           },
"promotion_candidates":
{ Args: { "p_centre": string }; Returns: Json
                           },
"readiness":
{ Args: { "p_language"?: string,"p_level": Database["public"]['Enums']["level_code"],"p_profile"?: string }; Returns: Json
                           },
"receipt_batch_lines":
{ Args: { "p_batch": string }; Returns: Json
                           },
"record_payment":
{ Args: { "p_amount": number,"p_fee_id": string,"p_method": Database["public"]['Enums']["payment_method"],"p_note"?: string,"p_reference"?: string }; Returns: Json
                           },
"record_student_payment":
{ Args: { "p_amount": number,"p_captured_at"?: string,"p_centre": string,"p_client_key"?: string,"p_fee_ids"?: (string)[],"p_method": Database["public"]['Enums']["payment_method"],"p_note"?: string,"p_reference"?: string,"p_student": string }; Returns: Json
                           },
"register_learner":
{ Args: { "p_certificates"?: Json,"p_email"?: string,"p_full_name": string,"p_goal": string,"p_goal_note"?: string,"p_language": string,"p_level_key": string,"p_phone"?: string,"p_ui_language"?: string }; Returns: Json
                           },
"register_options":
{ Args: { "p_centre": string,"p_level": string }; Returns: Json
                           },
"register_push_token":
{ Args: { "p_device"?: string,"p_platform": string,"p_token": string }; Returns: undefined
                           },
"reissue_certificate":
{ Args: { "p_changes"?: Json,"p_id": string,"p_reason"?: string }; Returns: Json
                           },
"reject_attendance_draft":
{ Args: { "p_draft": string }; Returns: undefined
                           },
"remove_absence":
{ Args: { "p_id": string }; Returns: undefined
                           },
"remove_guardian_link":
{ Args: { "p_link": string,"p_reason": string }; Returns: undefined
                           },
"remove_payout_account":
{ Args: { "p_id": string }; Returns: boolean
                           },
"remove_plan_item":
{ Args: { "p_id": string }; Returns: undefined
                           },
"remove_room":
{ Args: { "p_id": string }; Returns: undefined
                           },
"remove_staff":
{ Args: { "p_membership": string }; Returns: undefined
                           },
"remove_time_slot":
{ Args: { "p_id": string }; Returns: undefined
                           },
"reopen_payroll":
{ Args: { "p_centre": string,"p_from": string,"p_reason": string,"p_to": string }; Returns: number
                           },
"reorder_plan_items":
{ Args: { "p_class": string,"p_ids": (string)[] }; Returns: undefined
                           },
"rep_roster":
{ Args: { "p_session": string }; Returns: Json
                           },
"report_print_data":
{ Args: { "p_id": string }; Returns: Json
                           },
"reports_to_comment":
{ Args: { "p_centre": string }; Returns: Json
                           },
"request_intake":
{ Args: { "p_class": string,"p_note"?: string,"p_student"?: string }; Returns: Json
                           },
"request_meeting":
{ Args: { "p_alert"?: string,"p_centre": string,"p_note"?: string,"p_student": string }; Returns: string
                           },
"request_payout":
{ Args: { "p": Json,"p_centre": string,"p_provider": string,"p_provider_ref": string }; Returns: Json
                           },
"resolve_payout_review":
{ Args: { "p_paid": boolean,"p_payout": string,"p_reason": string }; Returns: Json
                           },
"resolve_provider_payment":
{ Args: { "p_provider": string,"p_ref"?: string,"p_txn"?: string }; Returns: Json
                           },
"resolve_system_event":
{ Args: { "p_id": number }; Returns: undefined
                           },
"respond_guardian_link":
{ Args: { "p_accept": boolean,"p_link": string }; Returns: string
                           },
"responsible_preview":
{ Args: { "p_centre": string,"p_email"?: string,"p_phone"?: string }; Returns: Json
                           },
"restore_record":
{ Args: { "p_id": string,"p_table": string }; Returns: undefined
                           },
"restore_summary":
{ Args: { "p_centre": string }; Returns: Json
                           },
"restore_with_reason":
{ Args: { "p_id": string,"p_reason": string,"p_table": string }; Returns: undefined
                           },
"retry_notification_delivery":
{ Args: { "p_id": string }; Returns: undefined
                           },
"revenue_analysis":
{ Args: { "p_centre": string,"p_from"?: string,"p_to"?: string }; Returns: Json
                           },
"review_all_exam_changes":
{ Args: { "p_approve": boolean,"p_source"?: string }; Returns: number
                           },
"review_answer":
{ Args: { "p_id": string,"p_quality": number,"p_source": string }; Returns: Json
                           },
"review_exam_change":
{ Args: { "p_approve": boolean,"p_change": string }; Returns: Json
                           },
"review_queue":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"revoke_certificate":
{ Args: { "p_id": string,"p_reason": string }; Returns: Json
                           },
"room_options":
{ Args: { "p_centre": string,"p_class"?: string,"p_end"?: string,"p_expected"?: number,"p_schedule"?: Json,"p_start"?: string }; Returns: Json
                           },
"room_overview":
{ Args: { "p_centre": string,"p_date"?: string }; Returns: Json
                           },
"run_assignment_reminders":
{ Args: { "p_now"?: string }; Returns: Json
                           },
"run_class_status_daily":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"run_course_end_reports":
{ Args: { "p_today"?: string }; Returns: Json
                           },
"run_daily_summaries":
{ Args: { "p_day"?: string }; Returns: Json
                           },
"run_exam_fetch_daily":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"run_exam_reminders":
{ Args: { "p_today"?: string }; Returns: Json
                           },
"run_monthly_reports":
{ Args: { "p_today"?: string }; Returns: Json
                           },
"run_notify_dispatch":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"run_payment_reminders":
{ Args: { "p_today"?: string }; Returns: Json
                           },
"run_payments_reconcile":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"run_plan_reminders":
{ Args: { "p_today"?: string }; Returns: Json
                           },
"save_assessment_plan":
{ Args: { "p_level": string,"p_plan": Json,"p_preview"?: boolean }; Returns: Json
                           },
"save_assessment_scores":
{ Args: { "p_id": string,"p_reason"?: string,"p_rows": Json }; Returns: Json
                           },
"save_assignment_exercise":
{ Args: { "p_answers": Json,"p_body": Json,"p_class": string,"p_item"?: string,"p_title": string }; Returns: string
                           },
"save_attendance":
{ Args: { "p_rows": Json,"p_session": string }; Returns: number
                           },
"save_availability":
{ Args: { "p_centre": string,"p_profile"?: string,"p_windows": Json }; Returns: number
                           },
"save_case_appointment":
{ Args: { "p_at": string,"p_case": string,"p_id"?: string,"p_place"?: string,"p_status"?: string,"p_title": string }; Returns: string
                           },
"save_case_product":
{ Args: { "p_active"?: boolean,"p_centre": string,"p_checklist"?: Json,"p_id"?: string,"p_instalments"?: Json,"p_kind": string,"p_name": string,"p_price": number }; Returns: string
                           },
"save_case_stages":
{ Args: { "p_centre": string,"p_kind": string,"p_reason"?: string,"p_stages": Json }; Returns: Json
                           },
"save_centre_config":
{ Args: { "p_centre": string,"p_patch": Json,"p_preview"?: boolean }; Returns: Json
                           },
"save_centre_exam":
{ Args: { "p": Json,"p_centre": string }; Returns: Json
                           },
"save_class_schedule":
{ Args: { "p_class": string,"p_keep_teacher"?: boolean,"p_reason"?: string,"p_room"?: string,"p_schedule"?: Json,"p_slot"?: string,"p_teacher"?: string }; Returns: Json
                           },
"save_content_item":
{ Args: { "p_answers"?: Json,"p_item": Json }; Returns: string
                           },
"save_exam_results":
{ Args: { "p_exam": string,"p_rows": Json }; Returns: number
                           },
"save_fee_plan":
{ Args: { "p_centre": string,"p_id"?: string,"p_plan": Json }; Returns: string
                           },
"save_grade_sheet":
{ Args: { "p_assessment": string,"p_class": string,"p_date": string,"p_max": number,"p_old_name"?: string,"p_rows": Json }; Returns: Json
                           },
"save_grade_sheet_base":
{ Args: { "p_assessment": string,"p_class": string,"p_date": string,"p_max": number,"p_old_name"?: string,"p_rows": Json }; Returns: Json
                           },
"save_notification_template":
{ Args: { "p_body": string,"p_centre": string,"p_kind": string,"p_lang": string }; Returns: undefined
                           },
"save_plan_item":
{ Args: { "p_class": string,"p_item": Json }; Returns: string
                           },
"save_practice_note":
{ Args: { "p_note": string,"p_session": string }; Returns: undefined
                           },
"save_room":
{ Args: { "p_capacity"?: number,"p_centre": string,"p_id"?: string,"p_name": string,"p_note"?: string }; Returns: string
                           },
"save_staff_contract":
{ Args: { "p_body": string,"p_id": string,"p_membership": string,"p_sign"?: boolean,"p_signed_on"?: string,"p_title": string }; Returns: string
                           },
"save_staff_contract_template":
{ Args: { "p_body": string,"p_centre": string,"p_title": string }; Returns: undefined
                           },
"save_student_details":
{ Args: { "p_centre": string,"p_details": Json,"p_student": string }; Returns: Json
                           },
"save_textbook":
{ Args: { "p_centre": string,"p_id"?: string,"p_isbn"?: string,"p_language"?: string,"p_level"?: string,"p_note"?: string,"p_publisher"?: string,"p_title": string }; Returns: string
                           },
"save_textbook_exercise":
{ Args: { "p_ex": Json,"p_id"?: string,"p_items"?: Json,"p_lesson": string }; Returns: string
                           },
"save_textbook_lesson":
{ Args: { "p_id"?: string,"p_no": number,"p_textbook": string,"p_title"?: string }; Returns: string
                           },
"save_time_slot":
{ Args: { "p_centre": string,"p_end": string,"p_id"?: string,"p_name": string,"p_start": string,"p_weekdays": (number)[] }; Returns: string
                           },
"schedule_practice":
{ Args: { "p_class": string,"p_date": string,"p_end": string,"p_start": string,"p_topic"?: string,"p_tutor"?: string }; Returns: string
                           },
"session_draft":
{ Args: { "p_session": string }; Returns: Json
                           },
"set_avatar":
{ Args: { "p_path": string,"p_profile": string }; Returns: string
                           },
"set_case_document":
{ Args: { "p_document"?: string,"p_item": string,"p_note"?: string,"p_status": string }; Returns: undefined
                           },
"set_case_stage":
{ Args: { "p_case": string,"p_note"?: string,"p_stage": string }; Returns: undefined
                           },
"set_class_prices":
{ Args: { "p_class": string,"p_price_book"?: number,"p_price_course"?: number }; Returns: Json
                           },
"set_class_reps":
{ Args: { "p_class": string,"p_students": (string)[] }; Returns: number
                           },
"set_enrolment_result":
{ Args: { "p_enrolment": string,"p_reason"?: string,"p_status": string }; Returns: Json
                           },
"set_grading_scale":
{ Args: { "p_centre": string,"p_format": string,"p_scale": number }; Returns: Json
                           },
"set_intake":
{ Args: { "p_capacity"?: number,"p_class": string,"p_label"?: string,"p_registration"?: string }; Returns: Json
                           },
"set_lesson_audio":
{ Args: { "p_lesson": string,"p_path": string }; Returns: undefined
                           },
"set_level_prices":
{ Args: { "p_level": string,"p_price_book"?: number,"p_price_course": number }; Returns: Json
                           },
"set_member_notification_pref":
{ Args: { "p_centre": string,"p_channel": string,"p_enabled": boolean,"p_kind": string,"p_profile": string,"p_reason": string }; Returns: undefined
                           },
"set_mock_ai_module":
{ Args: { "p_attempt": string,"p_details": Json,"p_max": number,"p_module": string,"p_profile": string,"p_score": number }; Returns: Json
                           },
"set_no_smartphone":
{ Args: { "p_centre": string,"p_student": string,"p_value": boolean }; Returns: undefined
                           },
"set_notification_pref":
{ Args: { "p_channel": string,"p_enabled": boolean,"p_kind": string }; Returns: undefined
                           },
"set_pass_rule":
{ Args: { "p_apply_to_plans"?: boolean,"p_centre": string,"p_max_retakes"?: number,"p_module_min": number,"p_pass_mark": number,"p_retake_scope"?: string }; Returns: Json
                           },
"set_payment_block":
{ Args: { "p_blocked": boolean,"p_centre": string,"p_exempt_until"?: string,"p_reason": string,"p_scopes"?: (string)[],"p_student": string }; Returns: Json
                           },
"set_payment_policy":
{ Args: { "p_centre": string,"p_policy": Json }; Returns: Json
                           },
"set_payment_settings":
{ Args: { "p": Json }; Returns: Json
                           },
"set_plan_item_done":
{ Args: { "p_date"?: string,"p_done"?: boolean,"p_id": string }; Returns: undefined
                           },
"set_provider_txn":
{ Args: { "p_provider": string,"p_provider_ref": string,"p_txn": string }; Returns: boolean
                           },
"set_report_comment":
{ Args: { "p_comment": string,"p_report": string }; Returns: undefined
                           },
"set_staff_employment":
{ Args: { "p": Json,"p_membership": string }; Returns: Json
                           },
"set_staff_rights":
{ Args: { "p_membership": string,"p_rights": Json }; Returns: Json
                           },
"set_staff_status":
{ Args: { "p_membership": string,"p_status": string }; Returns: undefined
                           },
"set_substitute":
{ Args: { "p_class": string,"p_from"?: string,"p_reason"?: string,"p_teacher": string,"p_to"?: string,"p_weekdays"?: (number)[] }; Returns: Json
                           },
"set_target_exam":
{ Args: { "p_date"?: string,"p_level"?: Database["public"]['Enums']["level_code"],"p_session"?: string }; Returns: Json
                           },
"settings_catalogue":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"soft_delete":
{ Args: { "p_id": string,"p_table": string }; Returns: undefined
                           },
"speaking_quota":
{ Args: { "p_free_per_week"?: number,"p_language"?: string,"p_level": Database["public"]['Enums']["level_code"] }; Returns: Json
                           },
"speaking_topic":
{ Args: { "p_item": string }; Returns: Json
                           },
"staff_contact_preview":
{ Args: { "p_centre": string,"p_email"?: string,"p_full_name"?: string,"p_phone"?: string }; Returns: Json
                           },
"staff_contract_draft":
{ Args: { "p_lang"?: string,"p_membership": string }; Returns: Json
                           },
"staff_contract_pdf_data":
{ Args: { "p_id": string }; Returns: Json
                           },
"staff_contract_template":
{ Args: { "p_centre": string,"p_lang"?: string }; Returns: Json
                           },
"staff_detail":
{ Args: { "p_membership": string }; Returns: Json
                           },
"staff_invite_target":
{ Args: { "p_membership": string }; Returns: Json
                           },
"staff_list":
{ Args: { "p_centre": string }; Returns: Json
                           },
"start_fee_checkout":
{ Args: { "p_amount": number,"p_centre": string,"p_fee_ids"?: (string)[],"p_method": Database["public"]['Enums']["payment_method"],"p_phone": string,"p_provider": string,"p_provider_ref": string,"p_student": string }; Returns: Json
                           },
"start_level_pass":
{ Args: { "p_level": string,"p_method"?: Database["public"]['Enums']["payment_method"],"p_provider": string,"p_provider_ref": string }; Returns: Json
                           },
"start_mock_exam":
{ Args: { "p_centre"?: string,"p_item": string }; Returns: Json
                           },
"start_plan_checkout":
{ Args: { "p_centre": string,"p_months": number,"p_plan": string,"p_provider": string,"p_provider_ref": string }; Returns: Json
                           },
"start_speaking_session":
{ Args: { "p_centre"?: string,"p_free_per_week"?: number,"p_language"?: string,"p_level": Database["public"]['Enums']["level_code"],"p_target_minutes"?: number,"p_topic": string,"p_topic_item"?: string }; Returns: Json
                           },
"student_fees":
{ Args: { "p_centre": string,"p_student": string }; Returns: Json
                           },
"student_file":
{ Args: { "p_centre": string,"p_student": string }; Returns: Json
                           },
"student_guardians":
{ Args: { "p_centre": string,"p_student": string }; Returns: Json
                           },
"student_history":
{ Args: { "p_centre": string,"p_student": string }; Returns: Json
                           },
"student_home":
{ Args: { "p_centre": string }; Returns: Json
                           },
"student_home_base":
{ Args: { "p_centre": string }; Returns: Json
                           },
"submit_assignment_exercise":
{ Args: { "p_answers": Json,"p_assignment": string }; Returns: Json
                           },
"submit_attendance_draft":
{ Args: { "p_rows": Json,"p_session": string }; Returns: string
                           },
"submit_book_homework":
{ Args: { "p_answers": Json,"p_assignment": string }; Returns: Json
                           },
"submit_case_document":
{ Args: { "p_document": string,"p_item": string }; Returns: undefined
                           },
"submit_exercise":
{ Args: { "p_answers": Json,"p_centre"?: string,"p_item": string }; Returns: Json
                           },
"submit_game_score":
{ Args: { "p_centre"?: string,"p_duration_ms": number,"p_game": string,"p_level"?: Database["public"]['Enums']["level_code"],"p_max": number,"p_missed"?: Json,"p_score": number }; Returns: Json
                           },
"submit_mock_module":
{ Args: { "p_answers": Json,"p_attempt": string,"p_module": string }; Returns: Json
                           },
"substitute_options":
{ Args: { "p_class": string,"p_from"?: string,"p_to"?: string,"p_weekdays"?: (number)[] }; Returns: Json
                           },
"suggest_preset":
{ Args: { "p_answers": Json }; Returns: Json
                           },
"support_close":
{ Args: { "p_ticket": string }; Returns: undefined
                           },
"support_list":
{ Args: { "p_centre": string }; Returns: Json
                           },
"support_open":
{ Args: { "p_body": string,"p_category"?: string,"p_centre": string,"p_priority"?: string,"p_subject": string }; Returns: string
                           },
"support_reply":
{ Args: { "p_body": string,"p_internal"?: boolean,"p_ticket": string }; Returns: undefined
                           },
"support_thread":
{ Args: { "p_ticket": string }; Returns: Json
                           },
"system_health":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"teacher_options":
{ Args: { "p_centre": string,"p_class"?: string,"p_end"?: string,"p_schedule"?: Json,"p_start"?: string }; Returns: Json
                           },
"teacher_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"teacher_planning":
{ Args: { "p_centre": string,"p_profile"?: string,"p_week_start"?: string }; Returns: Json
                           },
"textbook_tree":
{ Args: { "p_textbook": string }; Returns: Json
                           },
"till_report":
{ Args: { "p_centre": string,"p_day"?: string }; Returns: Json
                           },
"transfer_student":
{ Args: { "p_class"?: string,"p_from": string,"p_reason": string,"p_student": string,"p_to": string }; Returns: Json
                           },
"transfer_targets":
{ Args: { "p_from": string }; Returns: Json
                           },
"tutor_class":
{ Args: { "p_class": string }; Returns: Json
                           },
"tutor_home":
{ Args: { "p_centre": string }; Returns: Json
                           },
"unassign_tutor":
{ Args: { "p_class": string,"p_tutor": string }; Returns: undefined
                           },
"unregister_push_token":
{ Args: { "p_token": string }; Returns: undefined
                           },
"upcoming_intakes":
{ Args: { "p_centre": string,"p_level"?: string }; Returns: Json
                           },
"update_centre_profile":
{ Args: { "p": Json,"p_centre": string }; Returns: Json
                           },
"update_guardian_link":
{ Args: { "p_link": string,"p_reason"?: string,"p_relation"?: string,"p_sees_finance"?: boolean }; Returns: undefined
                           },
"update_my_profile":
{ Args: { "p_email"?: string,"p_full_name"?: string,"p_language"?: string,"p_phone"?: string }; Returns: Json
                           },
"update_person":
{ Args: { "p_centre"?: string,"p_patch": Json,"p_profile": string,"p_reason"?: string }; Returns: Json
                           },
"update_staff_profile":
{ Args: { "p": Json,"p_membership": string }; Returns: undefined
                           },
"upsert_exam_session":
{ Args: { "p": Json }; Returns: string
                           },
"verify_certificate":
{ Args: { "p_token": string }; Returns: Json
                           },
"verify_receipt":
{ Args: { "p_token": string }; Returns: Json
                           },
"void_payment":
{ Args: { "p_payment": string,"p_reason": string }; Returns: Json
                           },
"waitlist_enrol":
{ Args: { "p_class"?: string,"p_create_fees"?: boolean,"p_request": string,"p_student"?: string }; Returns: Json
                           },
"wallet_summary":
{ Args: { "p_centre": string,"p_limit"?: number }; Returns: Json
                           },
"week_timetable":
{ Args: { "p_centre": string,"p_room"?: string,"p_teacher"?: string,"p_week_start": string }; Returns: Json
                           },
"withdraw_enrolment":
{ Args: { "p_cancel_open_fees"?: boolean,"p_enrolment": string,"p_reason": string }; Returns: Json
                           }
          }
          Enums: {
            "app_role": "super_admin"|"owner"|"front_desk"|"teacher"|"student"|"parent"|"tutor"|"director_viewer"|"platform_staff","attendance_status": "present"|"absent"|"late"|"excused","fee_type": "course"|"book"|"app_pass"|"exam"|"registration"|"other"|"contract","level_code": "A1"|"A2"|"B1"|"B2"|"C1"|"C2","membership_status": "active"|"invited"|"suspended","pass_status": "pending"|"active"|"expired"|"cancelled","payment_method": "cash"|"momo"|"orange"|"mock"|"other","provider_status": "pending"|"paid"|"failed"|"cancelled","skill": "horen"|"lesen"|"schreiben"|"sprechen"|"grammar"|"vocab"|"game"|"mixed"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_role": ["super_admin", "owner", "front_desk", "teacher", "student", "parent", "tutor", "director_viewer", "platform_staff"],"attendance_status": ["present", "absent", "late", "excused"],"fee_type": ["course", "book", "app_pass", "exam", "registration", "other", "contract"],"level_code": ["A1", "A2", "B1", "B2", "C1", "C2"],"membership_status": ["active", "invited", "suspended"],"pass_status": ["pending", "active", "expired", "cancelled"],"payment_method": ["cash", "momo", "orange", "mock", "other"],"provider_status": ["pending", "paid", "failed", "cancelled"],"skill": ["horen", "lesen", "schreiben", "sprechen", "grammar", "vocab", "game", "mixed"]
          }
        }
} as const
