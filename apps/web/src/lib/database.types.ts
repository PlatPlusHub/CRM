
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "approval_requests": {
                  Row: {
                    "approval_status_code": string,"approval_type_code": string,"booking_item_id": string | null,"document_id": string | null,"id": string,"payload": Json | null,"reason": string | null,"rejection_reason": string | null,"related_entity_id": string,"related_entity_type": string,"requested_at": string,"requested_by": string | null,"requested_cost_amount": number | null,"requested_currency_code": string | null,"requested_selling_amount": number | null,"reviewed_at": string | null,"reviewed_by": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_status_code": string,"approval_type_code": string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id": string,"related_entity_type": string,"requested_at"?: string,"requested_by"?: string | null,"requested_cost_amount"?: number | null,"requested_currency_code"?: string | null,"requested_selling_amount"?: number | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "approval_status_code"?: string,"approval_type_code"?: string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id"?: string,"related_entity_type"?: string,"requested_at"?: string,"requested_by"?: string | null,"requested_cost_amount"?: number | null,"requested_currency_code"?: string | null,"requested_selling_amount"?: number | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "approval_requests_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "approval_requests_document_id_fkey"
      columns: ["tenant_id","document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "approval_requests_requested_by_fkey"
      columns: ["tenant_id","requested_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "approval_requests_requested_currency_code_fkey"
      columns: ["requested_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "approval_requests_reviewed_by_fkey"
      columns: ["tenant_id","reviewed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "approval_requests_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"attribution_clicks": {
                  Row: {
                    "attribution_source_code": string,"click_id": string | null,"clicked_at": string,"consent_ad_personalization": string | null,"consent_ad_user_data": string | null,"created_at": string,"gbraid": string | null,"gclid": string | null,"id": string,"landing_page_url": string | null,"lead_id": string | null,"marketing_campaign_id": string | null,"session_id": string | null,"tenant_id": string,"utm_campaign": string | null,"utm_content": string | null,"utm_medium": string | null,"utm_source": string | null,"utm_term": string | null,"wbraid": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attribution_source_code": string,"click_id"?: string | null,"clicked_at"?: string,"consent_ad_personalization"?: string | null,"consent_ad_user_data"?: string | null,"created_at"?: string,"gbraid"?: string | null,"gclid"?: string | null,"id"?: string,"landing_page_url"?: string | null,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"session_id"?: string | null,"tenant_id": string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null
                  }
                  Update: {
                    "attribution_source_code"?: string,"click_id"?: string | null,"clicked_at"?: string,"consent_ad_personalization"?: string | null,"consent_ad_user_data"?: string | null,"created_at"?: string,"gbraid"?: string | null,"gclid"?: string | null,"id"?: string,"landing_page_url"?: string | null,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"session_id"?: string | null,"tenant_id"?: string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "attribution_clicks_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "attribution_clicks_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "attribution_clicks_marketing_campaign_id_fkey"
      columns: ["tenant_id","marketing_campaign_id"]
isOneToOne: false
      referencedRelation: "marketing_campaigns"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "attribution_clicks_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_item_flight_segments": {
                  Row: {
                    "airline_code": string,"arrives_at": string | null,"booking_item_id": string,"booking_reference": string | null,"cabin_class_code": string | null,"created_at": string,"created_by": string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id": string,"is_active": boolean,"origin_airport_code": string,"passenger_id": string | null,"removed_at": string | null,"removed_by": string | null,"segment_number": number,"tenant_id": string,"ticket_number": string | null,"ticketing_deadline_at": string | null,"updated_at": string | null,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "airline_code": string,"arrives_at"?: string | null,"booking_item_id": string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id"?: string,"is_active"?: boolean,"origin_airport_code": string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id": string,"ticket_number"?: string | null,"ticketing_deadline_at"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Update: {
                    "airline_code"?: string,"arrives_at"?: string | null,"booking_item_id"?: string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at"?: string,"destination_airport_code"?: string,"flight_number"?: string,"id"?: string,"is_active"?: boolean,"origin_airport_code"?: string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id"?: string,"ticket_number"?: string | null,"ticketing_deadline_at"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_item_flight_segments_booking_item_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_flight_segments_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_flight_segments_passenger_fkey"
      columns: ["tenant_id","passenger_id"]
isOneToOne: false
      referencedRelation: "passengers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_flight_segments_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_flight_segments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_item_flight_segments_updated_by_fkey"
      columns: ["tenant_id","updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"booking_item_hotel_stays": {
                  Row: {
                    "board_basis_code": string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city": string | null,"confirmation_number": string | null,"country_code": string | null,"created_at": string,"created_by": string | null,"free_cancellation_ends_at": string | null,"hotel_name": string,"id": string,"is_active": boolean,"option_expires_at": string | null,"removed_at": string | null,"removed_by": string | null,"room_count": number,"room_type": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "board_basis_code"?: string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"free_cancellation_ends_at"?: string | null,"hotel_name": string,"id"?: string,"is_active"?: boolean,"option_expires_at"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Update: {
                    "board_basis_code"?: string | null,"booking_item_id"?: string,"check_in_on"?: string,"check_out_on"?: string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"free_cancellation_ends_at"?: string | null,"hotel_name"?: string,"id"?: string,"is_active"?: boolean,"option_expires_at"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_item_hotel_stays_booking_item_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_hotel_stays_country_code_fkey"
      columns: ["country_code"]
isOneToOne: false
      referencedRelation: "countries"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "booking_item_hotel_stays_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_hotel_stays_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_hotel_stays_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_item_hotel_stays_updated_by_fkey"
      columns: ["tenant_id","updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"booking_item_insurance_policies": {
                  Row: {
                    "booking_item_id": string,"cover_ends_on": string,"cover_starts_on": string,"created_at": string,"created_by": string | null,"id": string,"insurer_name": string,"is_active": boolean,"passenger_id": string | null,"policy_number": string | null,"removed_at": string | null,"removed_by": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_item_id": string,"cover_ends_on": string,"cover_starts_on": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"insurer_name": string,"is_active"?: boolean,"passenger_id"?: string | null,"policy_number"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Update: {
                    "booking_item_id"?: string,"cover_ends_on"?: string,"cover_starts_on"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"insurer_name"?: string,"is_active"?: boolean,"passenger_id"?: string | null,"policy_number"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_item_insurance_policies_booking_item_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_insurance_policies_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_insurance_policies_passenger_fkey"
      columns: ["tenant_id","passenger_id"]
isOneToOne: false
      referencedRelation: "passengers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_insurance_policies_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_insurance_policies_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_item_insurance_policies_updated_by_fkey"
      columns: ["tenant_id","updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"booking_item_passengers": {
                  Row: {
                    "booking_item_id": string,"cost_amount_override": number | null,"created_at": string,"id": string,"manifest_date_of_birth": string | null,"manifest_family_name": string | null,"manifest_first_name": string | null,"manifest_full_name": string | null,"manifest_passport_issuing_country_code": string | null,"manifest_passport_number": string | null,"passenger_corrected_at": string | null,"passenger_corrected_by": string | null,"passenger_correction_reason": string | null,"passenger_id": string,"selling_amount_override": number | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_item_id": string,"cost_amount_override"?: number | null,"created_at"?: string,"id"?: string,"manifest_date_of_birth"?: string | null,"manifest_family_name"?: string | null,"manifest_first_name"?: string | null,"manifest_full_name"?: string | null,"manifest_passport_issuing_country_code"?: string | null,"manifest_passport_number"?: string | null,"passenger_corrected_at"?: string | null,"passenger_corrected_by"?: string | null,"passenger_correction_reason"?: string | null,"passenger_id": string,"selling_amount_override"?: number | null,"tenant_id": string
                  }
                  Update: {
                    "booking_item_id"?: string,"cost_amount_override"?: number | null,"created_at"?: string,"id"?: string,"manifest_date_of_birth"?: string | null,"manifest_family_name"?: string | null,"manifest_first_name"?: string | null,"manifest_full_name"?: string | null,"manifest_passport_issuing_country_code"?: string | null,"manifest_passport_number"?: string | null,"passenger_corrected_at"?: string | null,"passenger_corrected_by"?: string | null,"passenger_correction_reason"?: string | null,"passenger_id"?: string,"selling_amount_override"?: number | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_item_passengers_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_passengers_corrected_by_fkey"
      columns: ["tenant_id","passenger_corrected_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_passengers_passenger_id_fkey"
      columns: ["tenant_id","passenger_id"]
isOneToOne: false
      referencedRelation: "passengers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_passengers_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_item_pilgrimages": {
                  Row: {
                    "booking_item_id": string,"created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"passenger_id": string | null,"permit_reference": string | null,"program_category_code": string,"program_name": string | null,"removed_at": string | null,"removed_by": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"passenger_id"?: string | null,"permit_reference"?: string | null,"program_category_code": string,"program_name"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Update: {
                    "booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"passenger_id"?: string | null,"permit_reference"?: string | null,"program_category_code"?: string,"program_name"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_item_pilgrimages_booking_item_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_pilgrimages_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_pilgrimages_passenger_fkey"
      columns: ["tenant_id","passenger_id"]
isOneToOne: false
      referencedRelation: "passengers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_pilgrimages_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_pilgrimages_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_item_pilgrimages_updated_by_fkey"
      columns: ["tenant_id","updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"booking_item_transfer_legs": {
                  Row: {
                    "booking_item_id": string,"created_at": string,"created_by": string | null,"dropoff_location": string,"id": string,"is_active": boolean,"passenger_count": number | null,"pickup_at": string,"pickup_location": string,"removed_at": string | null,"removed_by": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null,"vehicle_type_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"dropoff_location": string,"id"?: string,"is_active"?: boolean,"passenger_count"?: number | null,"pickup_at": string,"pickup_location": string,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null,"vehicle_type_code"?: string | null
                  }
                  Update: {
                    "booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"dropoff_location"?: string,"id"?: string,"is_active"?: boolean,"passenger_count"?: number | null,"pickup_at"?: string,"pickup_location"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null,"vehicle_type_code"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_item_transfer_legs_booking_item_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_transfer_legs_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_transfer_legs_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_transfer_legs_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_item_transfer_legs_updated_by_fkey"
      columns: ["tenant_id","updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"booking_item_visa_applications": {
                  Row: {
                    "application_reference": string | null,"barcode_or_sticker_reference": string | null,"booking_item_id": string,"created_at": string,"created_by": string | null,"destination_country_code": string,"expires_on": string | null,"id": string,"is_active": boolean,"issued_on": string | null,"passenger_id": string,"removed_at": string | null,"removed_by": string | null,"submitted_on": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null,"visa_number": string | null,"visa_type_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "application_reference"?: string | null,"barcode_or_sticker_reference"?: string | null,"booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"destination_country_code": string,"expires_on"?: string | null,"id"?: string,"is_active"?: boolean,"issued_on"?: string | null,"passenger_id": string,"removed_at"?: string | null,"removed_by"?: string | null,"submitted_on"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null,"visa_number"?: string | null,"visa_type_code": string
                  }
                  Update: {
                    "application_reference"?: string | null,"barcode_or_sticker_reference"?: string | null,"booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"destination_country_code"?: string,"expires_on"?: string | null,"id"?: string,"is_active"?: boolean,"issued_on"?: string | null,"passenger_id"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"submitted_on"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null,"visa_number"?: string | null,"visa_type_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_item_visa_applications_booking_item_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_visa_applications_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_visa_applications_destination_country_code_fkey"
      columns: ["destination_country_code"]
isOneToOne: false
      referencedRelation: "countries"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "booking_item_visa_applications_passenger_fkey"
      columns: ["tenant_id","passenger_id"]
isOneToOne: false
      referencedRelation: "passengers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_visa_applications_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_item_visa_applications_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_item_visa_applications_updated_by_fkey"
      columns: ["tenant_id","updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"booking_items": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"commission_rate": number | null,"completed_at": string | null,"cost_amount": number,"cost_locked_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"finance_approval_required": boolean,"finance_approval_status_code": string | null,"finance_approval_withdrawal_reason": string | null,"finance_approval_withdrawn_at": string | null,"finance_approval_withdrawn_by": string | null,"id": string,"is_archived": boolean,"issued_at": string | null,"no_show_at": string | null,"no_show_recorded_by": string | null,"operational_owner_user_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"quotation_item_id": string | null,"reassigned_at": string | null,"reassigned_by": string | null,"reassignment_reason": string | null,"sales_owner_branch_id": string | null,"sales_owner_department_id": string | null,"sales_owner_user_id": string | null,"selling_amount": number,"service_type_code": string,"sub_status_code": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_item_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code": string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code"?: string,"booking_id"?: string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_item_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code"?: string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_items_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_cancelled_by_fkey"
      columns: ["tenant_id","cancelled_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "booking_items_exchange_rate_id_fkey"
      columns: ["tenant_id","exchange_rate_id"]
isOneToOne: false
      referencedRelation: "exchange_rates"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_finance_withdrawn_by_fkey"
      columns: ["tenant_id","finance_approval_withdrawn_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_no_show_recorded_by_fkey"
      columns: ["tenant_id","no_show_recorded_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_operational_owner_user_id_fkey"
      columns: ["tenant_id","operational_owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_quotation_item_id_fkey"
      columns: ["tenant_id","quotation_item_id"]
isOneToOne: false
      referencedRelation: "quotation_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_reassigned_by_fkey"
      columns: ["tenant_id","reassigned_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_sales_owner_branch_id_fkey"
      columns: ["tenant_id","sales_owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_sales_owner_department_id_fkey"
      columns: ["tenant_id","sales_owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_sales_owner_user_id_fkey"
      columns: ["tenant_id","sales_owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_supplier_id_fkey"
      columns: ["tenant_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "booking_items_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_reference": string,"booking_status_code": string,"branch_id": string,"cancelled_at": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"department_id": string,"destination_city": string | null,"destination_country_code": string | null,"id": string,"is_archived": boolean,"lead_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"quotation_id": string | null,"tenant_id": string,"title": string,"travel_end_date": string | null,"travel_start_date": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_reference": string,"booking_status_code": string,"branch_id": string,"cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"department_id": string,"destination_city"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_id"?: string | null,"tenant_id": string,"title": string,"travel_end_date"?: string | null,"travel_start_date"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_reference"?: string,"booking_status_code"?: string,"branch_id"?: string,"cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"department_id"?: string,"destination_city"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_id"?: string | null,"tenant_id"?: string,"title"?: string,"travel_end_date"?: string | null,"travel_start_date"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_department_id_fkey"
      columns: ["tenant_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_destination_country_code_fkey"
      columns: ["destination_country_code"]
isOneToOne: false
      referencedRelation: "countries"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "bookings_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_quotation_id_fkey"
      columns: ["tenant_id","quotation_id"]
isOneToOne: false
      referencedRelation: "quotations"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "bookings_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"branch_business_hours": {
                  Row: {
                    "branch_id": string,"closes_at": string | null,"created_at": string,"day_of_week": number,"id": string,"is_closed": boolean,"notes": string | null,"opens_at": string | null,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"closes_at"?: string | null,"created_at"?: string,"day_of_week": number,"id"?: string,"is_closed"?: boolean,"notes"?: string | null,"opens_at"?: string | null,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "branch_id"?: string,"closes_at"?: string | null,"created_at"?: string,"day_of_week"?: number,"id"?: string,"is_closed"?: boolean,"notes"?: string | null,"opens_at"?: string | null,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "branch_business_hours_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "branch_business_hours_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"branches": {
                  Row: {
                    "address": string | null,"branch_type": string | null,"created_at": string,"id": string,"is_active": boolean,"name": string,"primary_phone": string | null,"slug": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"branch_type"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string,"primary_phone"?: string | null,"slug": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"branch_type"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"primary_phone"?: string | null,"slug"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "branches_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"campaign_daily_metrics": {
                  Row: {
                    "bookings_count": number | null,"clicks": number | null,"created_at": string,"currency_code": string | null,"id": string,"impressions": number | null,"leads_count": number | null,"marketing_campaign_id": string,"metric_date": string,"revenue_amount": number | null,"spend_amount": number | null,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bookings_count"?: number | null,"clicks"?: number | null,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"impressions"?: number | null,"leads_count"?: number | null,"marketing_campaign_id": string,"metric_date": string,"revenue_amount"?: number | null,"spend_amount"?: number | null,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "bookings_count"?: number | null,"clicks"?: number | null,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"impressions"?: number | null,"leads_count"?: number | null,"marketing_campaign_id"?: string,"metric_date"?: string,"revenue_amount"?: number | null,"spend_amount"?: number | null,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_daily_metrics_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "campaign_daily_metrics_marketing_campaign_id_fkey"
      columns: ["tenant_id","marketing_campaign_id"]
isOneToOne: false
      referencedRelation: "marketing_campaigns"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "campaign_daily_metrics_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"catalog_types": {
                  Row: {
                    "code": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"ownership_type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"ownership_type"?: string | null
                  }
                  Update: {
                    "code"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"ownership_type"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"catalog_values": {
                  Row: {
                    "catalog_type_code": string,"code": string,"created_at": string,"created_by": string | null,"description": string | null,"id": string,"is_active": boolean,"is_system": boolean,"label": string,"sort_order": number,"tenant_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "catalog_type_code": string,"code": string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"label": string,"sort_order"?: number,"tenant_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "catalog_type_code"?: string,"code"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"label"?: string,"sort_order"?: number,"tenant_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "catalog_values_catalog_type_code_fkey"
      columns: ["catalog_type_code"]
isOneToOne: false
      referencedRelation: "catalog_types"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "catalog_values_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "catalog_values_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"chart_of_accounts": {
                  Row: {
                    "account_type": string,"code": string,"created_at": string,"id": string,"is_active": boolean,"is_system_default": boolean,"name": string,"parent_account_id": string | null,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_type": string,"code": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_system_default"?: boolean,"name": string,"parent_account_id"?: string | null,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "account_type"?: string,"code"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_system_default"?: boolean,"name"?: string,"parent_account_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chart_of_accounts_parent_account_id_fkey"
      columns: ["tenant_id","parent_account_id"]
isOneToOne: false
      referencedRelation: "chart_of_accounts"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "chart_of_accounts_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"company_assets": {
                  Row: {
                    "asset_kind": string,"asset_type": string,"branch_id": string | null,"created_at": string,"currency_code": string | null,"ends_on": string | null,"id": string,"name": string,"purchase_amount": number | null,"purchase_date": string | null,"starts_on": string | null,"status": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asset_kind"?: string,"asset_type": string,"branch_id"?: string | null,"created_at"?: string,"currency_code"?: string | null,"ends_on"?: string | null,"id"?: string,"name": string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"starts_on"?: string | null,"status": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "asset_kind"?: string,"asset_type"?: string,"branch_id"?: string | null,"created_at"?: string,"currency_code"?: string | null,"ends_on"?: string | null,"id"?: string,"name"?: string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"starts_on"?: string | null,"status"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_assets_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "company_assets_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "company_assets_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"complaints": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_id": string | null,"booking_item_id": string | null,"closed_at": string | null,"complaint_category_code": string,"complaint_severity_code": string,"complaint_status_code": string,"created_at": string,"created_by": string | null,"customer_id": string,"description": string | null,"id": string,"is_archived": boolean,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"resolution_notes": string | null,"resolved_at": string | null,"tenant_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"closed_at"?: string | null,"complaint_category_code": string,"complaint_severity_code": string,"complaint_status_code": string,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"resolution_notes"?: string | null,"resolved_at"?: string | null,"tenant_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"closed_at"?: string | null,"complaint_category_code"?: string,"complaint_severity_code"?: string,"complaint_status_code"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"resolution_notes"?: string | null,"resolved_at"?: string | null,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "complaints_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "complaints_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"conversation_messages": {
                  Row: {
                    "conversation_id": string,"created_at": string,"external_message_id": string | null,"id": string,"message_direction_code": string,"message_text": string | null,"metadata": Json | null,"received_at": string | null,"sender_type_code": string,"sender_user_id": string | null,"sent_at": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id": string,"created_at"?: string,"external_message_id"?: string | null,"id"?: string,"message_direction_code": string,"message_text"?: string | null,"metadata"?: Json | null,"received_at"?: string | null,"sender_type_code": string,"sender_user_id"?: string | null,"sent_at"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "conversation_id"?: string,"created_at"?: string,"external_message_id"?: string | null,"id"?: string,"message_direction_code"?: string,"message_text"?: string | null,"metadata"?: Json | null,"received_at"?: string | null,"sender_type_code"?: string,"sender_user_id"?: string | null,"sent_at"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_messages_conversation_id_fkey"
      columns: ["tenant_id","conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversation_messages_sender_user_id_fkey"
      columns: ["tenant_id","sender_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversation_messages_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "booking_id": string | null,"booking_item_id": string | null,"channel_code": string,"closed_at": string | null,"conversation_status_code": string,"created_at": string,"current_branch_id": string | null,"current_department_id": string | null,"customer_id": string | null,"external_conversation_id": string | null,"id": string,"lead_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"started_at": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: string | null,"booking_item_id"?: string | null,"channel_code": string,"closed_at"?: string | null,"conversation_status_code": string,"created_at"?: string,"current_branch_id"?: string | null,"current_department_id"?: string | null,"customer_id"?: string | null,"external_conversation_id"?: string | null,"id"?: string,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"started_at"?: string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "booking_id"?: string | null,"booking_item_id"?: string | null,"channel_code"?: string,"closed_at"?: string | null,"conversation_status_code"?: string,"created_at"?: string,"current_branch_id"?: string | null,"current_department_id"?: string | null,"customer_id"?: string | null,"external_conversation_id"?: string | null,"id"?: string,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"started_at"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_current_branch_id_fkey"
      columns: ["tenant_id","current_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_current_department_id_fkey"
      columns: ["tenant_id","current_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "conversations_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"countries": {
                  Row: {
                    "code": string,"created_at": string,"is_active": boolean,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"currencies": {
                  Row: {
                    "code": string,"created_at": string,"decimal_places": number,"is_active": boolean,"name": string,"symbol": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"decimal_places"?: number,"is_active"?: boolean,"name": string,"symbol"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"decimal_places"?: number,"is_active"?: boolean,"name"?: string,"symbol"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_consents": {
                  Row: {
                    "channel_code": string,"consent_status_code": string,"created_at": string,"created_by": string | null,"customer_id": string,"evidence": string | null,"id": string,"purpose_code": string,"seq": number,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_code": string,"consent_status_code": string,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"evidence"?: string | null,"id"?: string,"purpose_code": string,"seq"?: never,"tenant_id": string
                  }
                  Update: {
                    "channel_code"?: string,"consent_status_code"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"evidence"?: string | null,"id"?: string,"purpose_code"?: string,"seq"?: never,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_consents_tenant_id_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_consents_tenant_id_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_consents_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_contact_methods": {
                  Row: {
                    "contact_method_type_code": string,"created_at": string,"customer_id": string,"id": string,"is_primary": boolean,"is_verified": boolean,"tenant_id": string,"updated_at": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_method_type_code": string,"created_at"?: string,"customer_id": string,"id"?: string,"is_primary"?: boolean,"is_verified"?: boolean,"tenant_id": string,"updated_at"?: string,"value": string
                  }
                  Update: {
                    "contact_method_type_code"?: string,"created_at"?: string,"customer_id"?: string,"id"?: string,"is_primary"?: boolean,"is_verified"?: boolean,"tenant_id"?: string,"updated_at"?: string,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_contact_methods_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_contact_methods_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_identity_merges": {
                  Row: {
                    "created_at": string,"id": string,"merged_by": string | null,"reason": string | null,"source_customer_id": string,"target_customer_id": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"merged_by"?: string | null,"reason"?: string | null,"source_customer_id": string,"target_customer_id": string,"tenant_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"merged_by"?: string | null,"reason"?: string | null,"source_customer_id"?: string,"target_customer_id"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_identity_merges_merged_by_fkey"
      columns: ["tenant_id","merged_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_identity_merges_source_customer_id_fkey"
      columns: ["tenant_id","source_customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_identity_merges_target_customer_id_fkey"
      columns: ["tenant_id","target_customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_identity_merges_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_identity_signals": {
                  Row: {
                    "created_at": string,"customer_id": string,"id": string,"signal_type_code": string,"signal_value": string,"source_entity_id": string | null,"source_entity_type": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"id"?: string,"signal_type_code": string,"signal_value": string,"source_entity_id"?: string | null,"source_entity_type"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"id"?: string,"signal_type_code"?: string,"signal_value"?: string,"source_entity_id"?: string | null,"source_entity_type"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_identity_signals_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_identity_signals_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_notes": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"id": string,"is_archived": boolean,"is_confidential": boolean,"is_pinned": boolean,"note_text": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"is_pinned"?: boolean,"note_text": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"is_pinned"?: boolean,"note_text"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_notes_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_notes_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_notes_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_notes_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_segments": {
                  Row: {
                    "created_at": string,"created_by": string | null,"destination_country_code": string | null,"id": string,"is_archived": boolean,"last_trip_max_days_ago": number | null,"last_trip_min_days_ago": number | null,"min_spend": number | null,"name": string,"season_months": (number)[],"spend_currency_code": string | null,"tag_codes": (string)[],"tenant_id": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"last_trip_max_days_ago"?: number | null,"last_trip_min_days_ago"?: number | null,"min_spend"?: number | null,"name": string,"season_months"?: (number)[],"spend_currency_code"?: string | null,"tag_codes"?: (string)[],"tenant_id": string,"updated_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"last_trip_max_days_ago"?: number | null,"last_trip_min_days_ago"?: number | null,"min_spend"?: number | null,"name"?: string,"season_months"?: (number)[],"spend_currency_code"?: string | null,"tag_codes"?: (string)[],"tenant_id"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_segments_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_segments_destination_country_code_fkey"
      columns: ["destination_country_code"]
isOneToOne: false
      referencedRelation: "countries"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "customer_segments_spend_currency_code_fkey"
      columns: ["spend_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "customer_segments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_tags": {
                  Row: {
                    "created_at": string,"created_by": string | null,"customer_id": string,"id": string,"is_active": boolean,"removed_at": string | null,"removed_by": string | null,"tag_code": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id": string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code": string,"tenant_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_tags_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_tags_customer_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_tags_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customer_tags_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"branch_id": string | null,"company_name": string | null,"created_at": string,"created_by": string | null,"credit_limit_amount": number | null,"credit_limit_currency_code": string | null,"customer_type_code": string,"duplicate_phone_approved": boolean,"family_name": string | null,"first_name": string | null,"first_registered_branch_id": string | null,"first_registered_user_id": string | null,"full_name": string,"id": string,"is_archived": boolean,"last_interaction_at": string | null,"last_interaction_branch_id": string | null,"last_interaction_user_id": string | null,"marketing_opt_in": boolean,"preferred_contact_method_code": string | null,"preferred_language_code": string | null,"primary_email": string | null,"primary_phone": string | null,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code": string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name": string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code"?: string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customers_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customers_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customers_credit_limit_currency_code_fkey"
      columns: ["credit_limit_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "customers_first_registered_branch_id_fkey"
      columns: ["tenant_id","first_registered_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customers_first_registered_user_id_fkey"
      columns: ["tenant_id","first_registered_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customers_last_interaction_branch_id_fkey"
      columns: ["tenant_id","last_interaction_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customers_last_interaction_user_id_fkey"
      columns: ["tenant_id","last_interaction_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "customers_preferred_language_code_fkey"
      columns: ["preferred_language_code"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "customers_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"departments": {
                  Row: {
                    "branch_id": string,"created_at": string,"department_type_code": string,"id": string,"is_active": boolean,"name": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"created_at"?: string,"department_type_code": string,"id"?: string,"is_active"?: boolean,"name": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "branch_id"?: string,"created_at"?: string,"department_type_code"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "departments_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "departments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"document_links": {
                  Row: {
                    "booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"document_id": string,"id": string,"invoice_id": string | null,"passenger_id": string | null,"quotation_id": string | null,"receipt_id": string | null,"subscription_payment_proof_id": string | null,"supplier_id": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"document_id": string,"id"?: string,"invoice_id"?: string | null,"passenger_id"?: string | null,"quotation_id"?: string | null,"receipt_id"?: string | null,"subscription_payment_proof_id"?: string | null,"supplier_id"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"document_id"?: string,"id"?: string,"invoice_id"?: string | null,"passenger_id"?: string | null,"quotation_id"?: string | null,"receipt_id"?: string | null,"subscription_payment_proof_id"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_links_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_document_id_fkey"
      columns: ["tenant_id","document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_invoice_id_fkey"
      columns: ["tenant_id","invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_passenger_id_fkey"
      columns: ["tenant_id","passenger_id"]
isOneToOne: false
      referencedRelation: "passengers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_quotation_id_fkey"
      columns: ["tenant_id","quotation_id"]
isOneToOne: false
      referencedRelation: "quotations"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_receipt_id_fkey"
      columns: ["tenant_id","receipt_id"]
isOneToOne: false
      referencedRelation: "receipts"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_subscription_payment_proof_id_fkey"
      columns: ["tenant_id","subscription_payment_proof_id"]
isOneToOne: false
      referencedRelation: "subscription_payment_proofs"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_supplier_id_fkey"
      columns: ["tenant_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_links_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"document_retention_policies": {
                  Row: {
                    "created_at": string,"created_by": string | null,"document_type_code": string,"id": string,"is_active": boolean,"reason": string | null,"retention_days": number,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"document_type_code": string,"id"?: string,"is_active"?: boolean,"reason"?: string | null,"retention_days": number,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"document_type_code"?: string,"id"?: string,"is_active"?: boolean,"reason"?: string | null,"retention_days"?: number,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_retention_policies_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_retention_policies_tenant_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"document_storage_findings": {
                  Row: {
                    "attempt_count": number,"details": Json | null,"document_version_id": string | null,"finding_type_code": string,"first_seen_at": string,"id": string,"last_attempt_at": string | null,"last_error": string | null,"last_seen_at": string,"resolution_code": string | null,"resolution_note": string | null,"resolved_at": string | null,"storage_path": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_count"?: number,"details"?: Json | null,"document_version_id"?: string | null,"finding_type_code": string,"first_seen_at"?: string,"id"?: string,"last_attempt_at"?: string | null,"last_error"?: string | null,"last_seen_at"?: string,"resolution_code"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"storage_path"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "attempt_count"?: number,"details"?: Json | null,"document_version_id"?: string | null,"finding_type_code"?: string,"first_seen_at"?: string,"id"?: string,"last_attempt_at"?: string | null,"last_error"?: string | null,"last_seen_at"?: string,"resolution_code"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"storage_path"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_storage_findings_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_storage_findings_version_fkey"
      columns: ["tenant_id","document_version_id"]
isOneToOne: false
      referencedRelation: "document_versions"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"document_versions": {
                  Row: {
                    "awaiting_file": boolean,"document_id": string,"file_name": string,"file_size": number | null,"file_type_code": string,"id": string,"is_current": boolean,"storage_path": string,"tenant_id": string,"uploaded_at": string,"uploaded_by": string | null,"version_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "awaiting_file"?: boolean,"document_id": string,"file_name": string,"file_size"?: number | null,"file_type_code": string,"id"?: string,"is_current"?: boolean,"storage_path": string,"tenant_id": string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number": number
                  }
                  Update: {
                    "awaiting_file"?: boolean,"document_id"?: string,"file_name"?: string,"file_size"?: number | null,"file_type_code"?: string,"id"?: string,"is_current"?: boolean,"storage_path"?: string,"tenant_id"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_versions_document_id_fkey"
      columns: ["tenant_id","document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "document_versions_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_versions_uploaded_by_fkey"
      columns: ["tenant_id","uploaded_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"created_by": string | null,"current_version_id": string | null,"document_type_code": string,"expires_at": string | null,"id": string,"is_archived": boolean,"is_confidential": boolean,"legal_hold_active": boolean,"legal_hold_changed_at": string | null,"legal_hold_changed_by": string | null,"legal_hold_reason": string | null,"lifecycle_status_code": string,"tenant_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_version_id"?: string | null,"document_type_code": string,"expires_at"?: string | null,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"legal_hold_active"?: boolean,"legal_hold_changed_at"?: string | null,"legal_hold_changed_by"?: string | null,"legal_hold_reason"?: string | null,"lifecycle_status_code": string,"tenant_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_version_id"?: string | null,"document_type_code"?: string,"expires_at"?: string | null,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"legal_hold_active"?: boolean,"legal_hold_changed_at"?: string | null,"legal_hold_changed_by"?: string | null,"legal_hold_reason"?: string | null,"lifecycle_status_code"?: string,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "documents_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "documents_current_version_id_fkey"
      columns: ["tenant_id","current_version_id"]
isOneToOne: false
      referencedRelation: "document_versions"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "documents_legal_hold_changed_by_fkey"
      columns: ["tenant_id","legal_hold_changed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "documents_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "actor_user_id": string | null,"created_at": string,"entity_id": string,"entity_type": string,"event_type_code": string,"id": string,"new_state": string | null,"payload": Json | null,"previous_state": string | null,"reason": string | null,"seq": number,"severity_code": string,"tenant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_user_id"?: string | null,"created_at"?: string,"entity_id": string,"entity_type": string,"event_type_code": string,"id"?: string,"new_state"?: string | null,"payload"?: Json | null,"previous_state"?: string | null,"reason"?: string | null,"seq"?: never,"severity_code": string,"tenant_id"?: string | null
                  }
                  Update: {
                    "actor_user_id"?: string | null,"created_at"?: string,"entity_id"?: string,"entity_type"?: string,"event_type_code"?: string,"id"?: string,"new_state"?: string | null,"payload"?: Json | null,"previous_state"?: string | null,"reason"?: string | null,"seq"?: never,"severity_code"?: string,"tenant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_actor_user_id_fkey"
      columns: ["tenant_id","actor_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "events_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"exchange_rate_adjustments": {
                  Row: {
                    "booking_item_id": string,"created_at": string,"created_by": string | null,"id": string,"new_exchange_rate_id": string,"original_exchange_rate_id": string,"reason_code": string | null,"reason_text": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"new_exchange_rate_id": string,"original_exchange_rate_id": string,"reason_code"?: string | null,"reason_text"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"new_exchange_rate_id"?: string,"original_exchange_rate_id"?: string,"reason_code"?: string | null,"reason_text"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exchange_rate_adjustments_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "exchange_rate_adjustments_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "exchange_rate_adjustments_new_exchange_rate_id_fkey"
      columns: ["tenant_id","new_exchange_rate_id"]
isOneToOne: false
      referencedRelation: "exchange_rates"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "exchange_rate_adjustments_original_exchange_rate_id_fkey"
      columns: ["tenant_id","original_exchange_rate_id"]
isOneToOne: false
      referencedRelation: "exchange_rates"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "exchange_rate_adjustments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"exchange_rates": {
                  Row: {
                    "created_at": string,"effective_at": string,"from_currency_code": string,"id": string,"rate": number,"set_by": string | null,"source_note": string | null,"tenant_id": string,"to_currency_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"effective_at"?: string,"from_currency_code": string,"id"?: string,"rate": number,"set_by"?: string | null,"source_note"?: string | null,"tenant_id": string,"to_currency_code": string
                  }
                  Update: {
                    "created_at"?: string,"effective_at"?: string,"from_currency_code"?: string,"id"?: string,"rate"?: number,"set_by"?: string | null,"source_note"?: string | null,"tenant_id"?: string,"to_currency_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exchange_rates_from_currency_code_fkey"
      columns: ["from_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "exchange_rates_set_by_fkey"
      columns: ["tenant_id","set_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "exchange_rates_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exchange_rates_to_currency_code_fkey"
      columns: ["to_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "account_amount": number | null,"account_currency_code": string | null,"amount": number,"branch_id": string | null,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"commission_month": string | null,"commission_user_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"expense_category_code": string,"financial_account_id": string | null,"id": string,"note": string | null,"paid_at": string,"paid_to": string | null,"reference_number": string | null,"statement_date": string | null,"tenant_id": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_amount"?: number | null,"account_currency_code"?: string | null,"amount": number,"branch_id"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_month"?: string | null,"commission_user_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"expense_category_code": string,"financial_account_id"?: string | null,"id"?: string,"note"?: string | null,"paid_at"?: string,"paid_to"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"tenant_id": string,"updated_at"?: string | null
                  }
                  Update: {
                    "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"branch_id"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_month"?: string | null,"commission_user_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"expense_category_code"?: string,"financial_account_id"?: string | null,"id"?: string,"note"?: string | null,"paid_at"?: string,"paid_to"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"tenant_id"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_account_currency_code_fkey"
      columns: ["account_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "expenses_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "expenses_cancelled_by_fkey"
      columns: ["tenant_id","cancelled_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "expenses_commission_user_id_fkey"
      columns: ["tenant_id","commission_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "expenses_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "expenses_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "expenses_exchange_rate_id_fkey"
      columns: ["tenant_id","exchange_rate_id"]
isOneToOne: false
      referencedRelation: "exchange_rates"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "expenses_financial_account_id_fkey"
      columns: ["tenant_id","financial_account_id"]
isOneToOne: false
      referencedRelation: "financial_accounts"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "expenses_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"feature_entitlements": {
                  Row: {
                    "created_at": string,"feature_code": string,"id": string,"is_enabled": boolean,"limit_value": number | null,"subscription_plan_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"feature_code": string,"id"?: string,"is_enabled"?: boolean,"limit_value"?: number | null,"subscription_plan_id": string
                  }
                  Update: {
                    "created_at"?: string,"feature_code"?: string,"id"?: string,"is_enabled"?: boolean,"limit_value"?: number | null,"subscription_plan_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "feature_entitlements_subscription_plan_id_fkey"
      columns: ["subscription_plan_id"]
isOneToOne: false
      referencedRelation: "subscription_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"feature_groups": {
                  Row: {
                    "code": string,"created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"name": string | null,"sort_order": number,"tenant_id": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string | null,"sort_order"?: number,"tenant_id": string,"updated_at"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string | null,"sort_order"?: number,"tenant_id"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "feature_groups_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "feature_groups_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"financial_accounts": {
                  Row: {
                    "created_at": string,"currency_code": string,"financial_account_type_code": string,"id": string,"is_active": boolean,"name": string,"opening_balance": number,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency_code": string,"financial_account_type_code": string,"id"?: string,"is_active"?: boolean,"name": string,"opening_balance"?: number,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency_code"?: string,"financial_account_type_code"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"opening_balance"?: number,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "financial_accounts_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "financial_accounts_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"holidays": {
                  Row: {
                    "branch_id": string | null,"created_at": string,"description": string | null,"holiday_date": string,"id": string,"is_recurring": boolean,"name": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"created_at"?: string,"description"?: string | null,"holiday_date": string,"id"?: string,"is_recurring"?: boolean,"name": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "branch_id"?: string | null,"created_at"?: string,"description"?: string | null,"holiday_date"?: string,"id"?: string,"is_recurring"?: boolean,"name"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "holidays_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "holidays_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"idempotency_keys": {
                  Row: {
                    "created_at": string,"idempotency_key": string,"operation_code": string,"request_digest": string,"result_id": string,"tenant_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"idempotency_key": string,"operation_code": string,"request_digest": string,"result_id": string,"tenant_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"idempotency_key"?: string,"operation_code"?: string,"request_digest"?: string,"result_id"?: string,"tenant_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "idempotency_keys_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idempotency_keys_tenant_id_user_id_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"integration_cursors": {
                  Row: {
                    "last_seq": number,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "last_seq"?: number,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "last_seq"?: number,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"internal_supplier_links": {
                  Row: {
                    "booking_item_id": string,"created_at": string,"id": string,"provider_branch_id": string,"provider_department_id": string,"requester_branch_id": string,"requester_department_id": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_item_id": string,"created_at"?: string,"id"?: string,"provider_branch_id": string,"provider_department_id": string,"requester_branch_id": string,"requester_department_id": string,"tenant_id": string
                  }
                  Update: {
                    "booking_item_id"?: string,"created_at"?: string,"id"?: string,"provider_branch_id"?: string,"provider_department_id"?: string,"requester_branch_id"?: string,"requester_department_id"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "internal_supplier_links_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "internal_supplier_links_provider_branch_id_fkey"
      columns: ["tenant_id","provider_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "internal_supplier_links_provider_department_id_fkey"
      columns: ["tenant_id","provider_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "internal_supplier_links_requester_branch_id_fkey"
      columns: ["tenant_id","requester_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "internal_supplier_links_requester_department_id_fkey"
      columns: ["tenant_id","requester_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "internal_supplier_links_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_id": string | null,"booking_item_id": string | null,"corrects_invoice_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string,"due_date": string | null,"external_response_at": string | null,"external_submission_id": string | null,"external_submission_status_code": string | null,"external_submitted_at": string | null,"id": string,"invoice_date": string,"invoice_number": string,"is_archived": boolean,"status_code": string,"tenant_id": string,"total_amount": number,"updated_at": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"corrects_invoice_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id": string,"due_date"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"invoice_date": string,"invoice_number": string,"is_archived"?: boolean,"status_code": string,"tenant_id": string,"total_amount"?: number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"corrects_invoice_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string,"due_date"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"invoice_date"?: string,"invoice_number"?: string,"is_archived"?: boolean,"status_code"?: string,"tenant_id"?: string,"total_amount"?: number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "invoices_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "invoices_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "invoices_corrects_invoice_fkey"
      columns: ["tenant_id","corrects_invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "invoices_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "invoices_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "invoices_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "invoices_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_voided_by_fkey"
      columns: ["tenant_id","voided_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"journal_entries": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"entry_date": string,"id": string,"is_voided": boolean,"source_entity_id": string | null,"source_type_code": string,"tenant_id": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"entry_date": string,"id"?: string,"is_voided"?: boolean,"source_entity_id"?: string | null,"source_type_code": string,"tenant_id": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"entry_date"?: string,"id"?: string,"is_voided"?: boolean,"source_entity_id"?: string | null,"source_type_code"?: string,"tenant_id"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_entries_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "journal_entries_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_entries_voided_by_fkey"
      columns: ["tenant_id","voided_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"journal_entry_lines": {
                  Row: {
                    "chart_account_id": string,"created_at": string,"credit_amount": number,"currency_code": string,"debit_amount": number,"description": string | null,"id": string,"journal_entry_id": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chart_account_id": string,"created_at"?: string,"credit_amount"?: number,"currency_code": string,"debit_amount"?: number,"description"?: string | null,"id"?: string,"journal_entry_id": string,"tenant_id": string
                  }
                  Update: {
                    "chart_account_id"?: string,"created_at"?: string,"credit_amount"?: number,"currency_code"?: string,"debit_amount"?: number,"description"?: string | null,"id"?: string,"journal_entry_id"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_entry_lines_chart_account_id_fkey"
      columns: ["tenant_id","chart_account_id"]
isOneToOne: false
      referencedRelation: "chart_of_accounts"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "journal_entry_lines_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "journal_entry_lines_journal_entry_id_fkey"
      columns: ["tenant_id","journal_entry_id"]
isOneToOne: false
      referencedRelation: "journal_entries"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "journal_entry_lines_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"languages": {
                  Row: {
                    "code": string,"created_at": string,"is_active": boolean,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lead_assignments": {
                  Row: {
                    "assigned_at": string,"assigned_by": string | null,"assigned_user_id": string,"assignment_reason": string | null,"id": string,"is_current": boolean,"lead_id": string,"tenant_id": string,"unassigned_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"assigned_user_id": string,"assignment_reason"?: string | null,"id"?: string,"is_current"?: boolean,"lead_id": string,"tenant_id": string,"unassigned_at"?: string | null
                  }
                  Update: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"assigned_user_id"?: string,"assignment_reason"?: string | null,"id"?: string,"is_current"?: boolean,"lead_id"?: string,"tenant_id"?: string,"unassigned_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_assignments_assigned_by_fkey"
      columns: ["tenant_id","assigned_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_assignments_assigned_user_id_fkey"
      columns: ["tenant_id","assigned_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_assignments_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_assignments_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_assignments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"lead_interactions": {
                  Row: {
                    "created_at": string,"id": string,"interaction_at": string,"interaction_type_code": string,"lead_id": string,"metadata": Json | null,"summary": string | null,"tenant_id": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"interaction_at"?: string,"interaction_type_code": string,"lead_id": string,"metadata"?: Json | null,"summary"?: string | null,"tenant_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"interaction_at"?: string,"interaction_type_code"?: string,"lead_id"?: string,"metadata"?: Json | null,"summary"?: string | null,"tenant_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_interactions_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_interactions_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_interactions_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lead_interactions_user_id_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"lead_tags": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"lead_id": string,"removed_at": string | null,"removed_by": string | null,"tag_code": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"lead_id": string,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code": string,"tenant_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"lead_id"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_tags_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_tags_lead_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_tags_lead_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_tags_removed_by_fkey"
      columns: ["tenant_id","removed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "lead_tags_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"assigned_user_id": string | null,"attribution_click_id": string | null,"branch_id": string,"closed_at": string | null,"closure_reason_code": string | null,"created_at": string,"created_by": string | null,"customer_id": string | null,"customer_name_snapshot": string | null,"customer_phone_snapshot": string | null,"department_id": string,"expected_value": number | null,"id": string,"is_archived": boolean,"last_contact_at": string | null,"lead_source_code": string,"lead_status_code": string,"next_follow_up_at": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"priority_code": string | null,"requested_service_type_code": string | null,"source_payload": Json | null,"tenant_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"assigned_user_id"?: string | null,"attribution_click_id"?: string | null,"branch_id": string,"closed_at"?: string | null,"closure_reason_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name_snapshot"?: string | null,"customer_phone_snapshot"?: string | null,"department_id": string,"expected_value"?: number | null,"id"?: string,"is_archived"?: boolean,"last_contact_at"?: string | null,"lead_source_code": string,"lead_status_code": string,"next_follow_up_at"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"priority_code"?: string | null,"requested_service_type_code"?: string | null,"source_payload"?: Json | null,"tenant_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"assigned_user_id"?: string | null,"attribution_click_id"?: string | null,"branch_id"?: string,"closed_at"?: string | null,"closure_reason_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name_snapshot"?: string | null,"customer_phone_snapshot"?: string | null,"department_id"?: string,"expected_value"?: number | null,"id"?: string,"is_archived"?: boolean,"last_contact_at"?: string | null,"lead_source_code"?: string,"lead_status_code"?: string,"next_follow_up_at"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"priority_code"?: string | null,"requested_service_type_code"?: string | null,"source_payload"?: Json | null,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_assigned_user_id_fkey"
      columns: ["tenant_id","assigned_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_attribution_click_id_fkey"
      columns: ["tenant_id","attribution_click_id"]
isOneToOne: false
      referencedRelation: "attribution_clicks"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_department_id_fkey"
      columns: ["tenant_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"marketing_campaigns": {
                  Row: {
                    "campaign_name": string,"created_at": string,"ended_at": string | null,"external_campaign_id": string | null,"id": string,"platform_code": string,"started_at": string | null,"status_code": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_name": string,"created_at"?: string,"ended_at"?: string | null,"external_campaign_id"?: string | null,"id"?: string,"platform_code": string,"started_at"?: string | null,"status_code": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "campaign_name"?: string,"created_at"?: string,"ended_at"?: string | null,"external_campaign_id"?: string | null,"id"?: string,"platform_code"?: string,"started_at"?: string | null,"status_code"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "marketing_campaigns_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"nationalities": {
                  Row: {
                    "code": string,"created_at": string,"is_active": boolean,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_deliveries": {
                  Row: {
                    "attempt_number": number,"channel_code": string,"claimed_at": string | null,"created_at": string,"delivery_status_code": string,"error_message": string | null,"failed_at": string | null,"id": string,"notification_id": string,"response_payload": Json | null,"sent_at": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_number"?: number,"channel_code": string,"claimed_at"?: string | null,"created_at"?: string,"delivery_status_code": string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"notification_id": string,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "attempt_number"?: number,"channel_code"?: string,"claimed_at"?: string | null,"created_at"?: string,"delivery_status_code"?: string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"notification_id"?: string,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_deliveries_notification_id_fkey"
      columns: ["tenant_id","notification_id"]
isOneToOne: false
      referencedRelation: "notifications"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "notification_deliveries_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"is_read": boolean,"notification_type_code": string,"read_at": string | null,"related_entity_id": string | null,"related_entity_type": string | null,"target_user_id": string,"tenant_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"is_read"?: boolean,"notification_type_code": string,"read_at"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"target_user_id": string,"tenant_id": string,"title": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"is_read"?: boolean,"notification_type_code"?: string,"read_at"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"target_user_id"?: string,"tenant_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_target_user_id_fkey"
      columns: ["tenant_id","target_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "notifications_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"offline_conversion_deliveries": {
                  Row: {
                    "attempt_number": number,"created_at": string,"delivery_status_code": string,"error_message": string | null,"failed_at": string | null,"id": string,"ingested_at": string | null,"offline_conversion_id": string,"platform_code": string,"provider_checked_at": string | null,"provider_request_id": string | null,"provider_status_code": string | null,"provider_status_payload": Json | null,"response_payload": Json | null,"sent_at": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_number"?: number,"created_at"?: string,"delivery_status_code": string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"ingested_at"?: string | null,"offline_conversion_id": string,"platform_code": string,"provider_checked_at"?: string | null,"provider_request_id"?: string | null,"provider_status_code"?: string | null,"provider_status_payload"?: Json | null,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "attempt_number"?: number,"created_at"?: string,"delivery_status_code"?: string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"ingested_at"?: string | null,"offline_conversion_id"?: string,"platform_code"?: string,"provider_checked_at"?: string | null,"provider_request_id"?: string | null,"provider_status_code"?: string | null,"provider_status_payload"?: Json | null,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offline_conversion_deliveries_offline_conversion_id_fkey"
      columns: ["tenant_id","offline_conversion_id"]
isOneToOne: false
      referencedRelation: "offline_conversions"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversion_deliveries_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"offline_conversions": {
                  Row: {
                    "attribution_click_id": string | null,"booking_id": string | null,"booking_item_id": string | null,"conversion_at": string,"conversion_event_type_code": string,"conversion_value": number | null,"created_at": string,"currency_code": string | null,"customer_email": string | null,"customer_id": string | null,"customer_phone": string | null,"id": string,"lead_id": string | null,"marketing_campaign_id": string | null,"payment_id": string | null,"source_event_seq": number | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attribution_click_id"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"conversion_at"?: string,"conversion_event_type_code": string,"conversion_value"?: number | null,"created_at"?: string,"currency_code"?: string | null,"customer_email"?: string | null,"customer_id"?: string | null,"customer_phone"?: string | null,"id"?: string,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"payment_id"?: string | null,"source_event_seq"?: number | null,"tenant_id": string
                  }
                  Update: {
                    "attribution_click_id"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"conversion_at"?: string,"conversion_event_type_code"?: string,"conversion_value"?: number | null,"created_at"?: string,"currency_code"?: string | null,"customer_email"?: string | null,"customer_id"?: string | null,"customer_phone"?: string | null,"id"?: string,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"payment_id"?: string | null,"source_event_seq"?: number | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offline_conversions_attribution_click_id_fkey"
      columns: ["tenant_id","attribution_click_id"]
isOneToOne: false
      referencedRelation: "attribution_clicks"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "offline_conversions_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_marketing_campaign_id_fkey"
      columns: ["tenant_id","marketing_campaign_id"]
isOneToOne: false
      referencedRelation: "marketing_campaigns"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_payment_id_fkey"
      columns: ["tenant_id","payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "offline_conversions_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"otp_challenges": {
                  Row: {
                    "auth_user_id": string,"created_at": string,"expires_at": string,"failed_attempts": number,"id": string,"sent_to_email": string,"status_code": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id": string,"created_at"?: string,"expires_at": string,"failed_attempts"?: number,"id"?: string,"sent_to_email": string,"status_code": string,"verified_at"?: string | null
                  }
                  Update: {
                    "auth_user_id"?: string,"created_at"?: string,"expires_at"?: string,"failed_attempts"?: number,"id"?: string,"sent_to_email"?: string,"status_code"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"passengers": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"branch_id": string | null,"created_at": string,"customer_id": string | null,"date_of_birth": string | null,"family_name": string,"first_name": string,"full_name": string,"id": string,"is_archived": boolean,"nationality_code": string | null,"passenger_type_code": string,"passport_expiry_date": string | null,"passport_issue_date": string | null,"passport_issuing_country_code": string | null,"passport_number": string | null,"relationship_to_customer_code": string | null,"tenant_id": string,"updated_at": string,"visa_expiry_date": string | null,"visa_issue_date": string | null,"visa_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name": string,"first_name": string,"full_name": string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code": string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id": string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name"?: string,"first_name"?: string,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code"?: string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id"?: string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "passengers_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "passengers_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "passengers_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "passengers_nationality_code_fkey"
      columns: ["nationality_code"]
isOneToOne: false
      referencedRelation: "nationalities"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "passengers_passport_issuing_country_code_fkey"
      columns: ["passport_issuing_country_code"]
isOneToOne: false
      referencedRelation: "countries"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "passengers_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_allocations": {
                  Row: {
                    "allocated_amount": number,"allocated_amount_invoice_currency": number | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"id": string,"invoice_id": string,"payment_id": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allocated_amount"?: number,"allocated_amount_invoice_currency"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"id"?: string,"invoice_id": string,"payment_id": string,"tenant_id": string
                  }
                  Update: {
                    "allocated_amount"?: number,"allocated_amount_invoice_currency"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"id"?: string,"invoice_id"?: string,"payment_id"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_allocations_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payment_allocations_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "payment_allocations_exchange_rate_id_fkey"
      columns: ["tenant_id","exchange_rate_id"]
isOneToOne: false
      referencedRelation: "exchange_rates"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payment_allocations_invoice_id_fkey"
      columns: ["tenant_id","invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payment_allocations_payment_id_fkey"
      columns: ["tenant_id","payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payment_allocations_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "account_amount": number | null,"account_currency_code": string | null,"amount": number,"booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"exchange_rate_id": string | null,"financial_account_id": string | null,"id": string,"paid_at": string,"payment_direction_code": string,"payment_method_code": string,"received_by": string | null,"reference_number": string | null,"statement_date": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code": string,"payment_method_code": string,"received_by"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code"?: string,"payment_method_code"?: string,"received_by"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_account_currency_code_fkey"
      columns: ["account_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "payments_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "payments_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_exchange_rate_id_fkey"
      columns: ["tenant_id","exchange_rate_id"]
isOneToOne: false
      referencedRelation: "exchange_rates"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_financial_account_id_fkey"
      columns: ["tenant_id","financial_account_id"]
isOneToOne: false
      referencedRelation: "financial_accounts"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_received_by_fkey"
      columns: ["tenant_id","received_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_supplier_id_fkey"
      columns: ["tenant_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "payments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_verified_by_fkey"
      columns: ["tenant_id","verified_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"permissions": {
                  Row: {
                    "action_kind": string,"capability_group": string | null,"description": string | null,"id": string,"is_active": boolean,"is_system": boolean,"key": string,"name": string,"required_feature_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action_kind"?: string,"capability_group"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"key": string,"name": string,"required_feature_code"?: string | null
                  }
                  Update: {
                    "action_kind"?: string,"capability_group"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"key"?: string,"name"?: string,"required_feature_code"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"pilgrimage_price_caps": {
                  Row: {
                    "cap_amount": number,"created_at": string,"created_by": string | null,"currency_code": string,"id": string,"is_active": boolean,"program_category_code": string,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at": string | null,"valid_from": string,"valid_to": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cap_amount": number,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"id"?: string,"is_active"?: boolean,"program_category_code": string,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at"?: string | null,"valid_from": string,"valid_to": string
                  }
                  Update: {
                    "cap_amount"?: number,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"id"?: string,"is_active"?: boolean,"program_category_code"?: string,"season_label"?: string,"service_type_code"?: string,"source_reference"?: string,"tenant_id"?: string,"updated_at"?: string | null,"valid_from"?: string,"valid_to"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pilgrimage_price_caps_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "pilgrimage_price_caps_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "pilgrimage_price_caps_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"pilgrimage_season_places": {
                  Row: {
                    "created_at": string,"created_by": string | null,"departs_from": string,"departs_to": string,"id": string,"is_active": boolean,"places": number,"program_category_code": string | null,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"departs_from": string,"departs_to": string,"id"?: string,"is_active"?: boolean,"places": number,"program_category_code"?: string | null,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"departs_from"?: string,"departs_to"?: string,"id"?: string,"is_active"?: boolean,"places"?: number,"program_category_code"?: string | null,"season_label"?: string,"service_type_code"?: string,"source_reference"?: string,"tenant_id"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pilgrimage_season_places_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "pilgrimage_season_places_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"quotation_items": {
                  Row: {
                    "created_at": string,"currency_code": string,"description": string | null,"id": string,"program_category_code": string | null,"quantity": number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount": number,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency_code": string,"description"?: string | null,"id"?: string,"program_category_code"?: string | null,"quantity"?: number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount"?: number,"unit_price"?: number
                  }
                  Update: {
                    "created_at"?: string,"currency_code"?: string,"description"?: string | null,"id"?: string,"program_category_code"?: string | null,"quantity"?: number,"quotation_id"?: string,"service_type_code"?: string,"tenant_id"?: string,"total_amount"?: number,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotation_items_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "quotation_items_quotation_id_fkey"
      columns: ["tenant_id","quotation_id"]
isOneToOne: false
      referencedRelation: "quotations"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotation_items_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"quotations": {
                  Row: {
                    "accepted_at": string | null,"archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string,"id": string,"is_archived": boolean,"lead_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"quotation_number": string,"quotation_status_code": string,"rejected_at": string | null,"sent_at": string | null,"tenant_id": string,"total_amount": number,"updated_at": string,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id": string,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_number": string,"quotation_status_code": string,"rejected_at"?: string | null,"sent_at"?: string | null,"tenant_id": string,"total_amount"?: number,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_number"?: string,"quotation_status_code"?: string,"rejected_at"?: string | null,"sent_at"?: string | null,"tenant_id"?: string,"total_amount"?: number,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotations_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "quotations_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_lead_id_fkey"
      columns: ["tenant_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads_with_follow_up"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "quotations_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"receipts": {
                  Row: {
                    "created_at": string,"created_by": string | null,"external_response_at": string | null,"external_submission_id": string | null,"external_submission_status_code": string | null,"external_submitted_at": string | null,"id": string,"issued_at": string,"payment_id": string,"receipt_number": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"issued_at"?: string,"payment_id": string,"receipt_number": string,"tenant_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"issued_at"?: string,"payment_id"?: string,"receipt_number"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "receipts_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "receipts_payment_id_fkey"
      columns: ["tenant_id","payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "receipts_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"refunds": {
                  Row: {
                    "account_amount": number | null,"account_currency_code": string | null,"amount": number,"booking_id": string | null,"booking_item_id": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"exchange_rate_id": string | null,"financial_account_id": string | null,"id": string,"original_payment_id": string | null,"payment_direction_code": string,"refund_reason_code": string | null,"refund_status_code": string,"requested_at": string,"statement_date": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code": string,"refund_reason_code"?: string | null,"refund_status_code": string,"requested_at"?: string,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code"?: string,"refund_reason_code"?: string | null,"refund_status_code"?: string,"requested_at"?: string,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "refunds_account_currency_code_fkey"
      columns: ["account_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "refunds_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "refunds_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_exchange_rate_id_fkey"
      columns: ["tenant_id","exchange_rate_id"]
isOneToOne: false
      referencedRelation: "exchange_rates"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_financial_account_id_fkey"
      columns: ["tenant_id","financial_account_id"]
isOneToOne: false
      referencedRelation: "financial_accounts"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_original_payment_id_fkey"
      columns: ["tenant_id","original_payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_supplier_id_fkey"
      columns: ["tenant_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "refunds_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"reminder_log": {
                  Row: {
                    "created_at": string,"entity_id": string,"entity_type": string,"id": string,"notification_type_code": string,"recipient_count": number,"tenant_id": string,"window_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"entity_id": string,"entity_type": string,"id"?: string,"notification_type_code": string,"recipient_count": number,"tenant_id": string,"window_key": string
                  }
                  Update: {
                    "created_at"?: string,"entity_id"?: string,"entity_type"?: string,"id"?: string,"notification_type_code"?: string,"recipient_count"?: number,"tenant_id"?: string,"window_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminder_log_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"role_permissions": {
                  Row: {
                    "created_at": string,"id": string,"permission_id": string,"role_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"permission_id": string,"role_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"permission_id"?: string,"role_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_permission_id_fkey"
      columns: ["permission_id"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "role_permissions_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "code": string,"description": string | null,"id": string,"is_active": boolean,"is_system": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"name": string
                  }
                  Update: {
                    "code"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sales_targets": {
                  Row: {
                    "created_at": string,"created_by": string | null,"currency_code": string,"id": string,"target_amount": number,"target_month": string,"tenant_id": string,"updated_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"currency_code": string,"id"?: string,"target_amount": number,"target_month": string,"tenant_id": string,"updated_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"id"?: string,"target_amount"?: number,"target_month"?: string,"tenant_id"?: string,"updated_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sales_targets_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "sales_targets_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "sales_targets_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_targets_user_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"scheduled_job_findings": {
                  Row: {
                    "attempt_count": number,"entity_id": string | null,"entity_type": string | null,"finding_type_code": string,"first_seen_at": string,"id": string,"job_name": string,"last_seen_at": string,"message": string | null,"resolution_note": string | null,"resolved_at": string | null,"source_seq": number | null,"sqlstate": string | null,"tenant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_count"?: number,"entity_id"?: string | null,"entity_type"?: string | null,"finding_type_code": string,"first_seen_at"?: string,"id"?: string,"job_name": string,"last_seen_at"?: string,"message"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"source_seq"?: number | null,"sqlstate"?: string | null,"tenant_id"?: string | null
                  }
                  Update: {
                    "attempt_count"?: number,"entity_id"?: string | null,"entity_type"?: string | null,"finding_type_code"?: string,"first_seen_at"?: string,"id"?: string,"job_name"?: string,"last_seen_at"?: string,"message"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"source_seq"?: number | null,"sqlstate"?: string | null,"tenant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "scheduled_job_findings_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"security_events": {
                  Row: {
                    "created_at": string,"id": string,"ip_address": unknown,"payload": Json | null,"security_event_type_code": string,"seq": number,"tenant_id": string | null,"user_agent": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"ip_address"?: unknown,"payload"?: Json | null,"security_event_type_code": string,"seq"?: never,"tenant_id"?: string | null,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"ip_address"?: unknown,"payload"?: Json | null,"security_event_type_code"?: string,"seq"?: never,"tenant_id"?: string | null,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "security_events_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "security_events_user_id_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"service_requests": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"description": string | null,"id": string,"is_archived": boolean,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"requested_at": string,"resolved_at": string | null,"service_request_severity_code": string | null,"service_request_status_code": string,"service_request_type_code": string,"tenant_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"requested_at"?: string,"resolved_at"?: string | null,"service_request_severity_code"?: string | null,"service_request_status_code": string,"service_request_type_code": string,"tenant_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"requested_at"?: string,"resolved_at"?: string | null,"service_request_severity_code"?: string | null,"service_request_status_code"?: string,"service_request_type_code"?: string,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_requests_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_booking_id_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_booking_item_id_fkey"
      columns: ["tenant_id","booking_item_id"]
isOneToOne: false
      referencedRelation: "booking_items"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "service_requests_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"subscription_payment_proofs": {
                  Row: {
                    "document_id": string,"id": string,"review_notes": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status_code": string,"subscription_id": string,"tenant_id": string,"uploaded_at": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "document_id": string,"id"?: string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status_code": string,"subscription_id": string,"tenant_id": string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "document_id"?: string,"id"?: string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status_code"?: string,"subscription_id"?: string,"tenant_id"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscription_payment_proofs_document_id_fkey"
      columns: ["tenant_id","document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "subscription_payment_proofs_reviewed_by_fkey"
      columns: ["tenant_id","reviewed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "subscription_payment_proofs_subscription_id_fkey"
      columns: ["tenant_id","subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "subscription_payment_proofs_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscription_payment_proofs_uploaded_by_fkey"
      columns: ["tenant_id","uploaded_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"subscription_plans": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"plan_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"plan_code": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"plan_code"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "auto_renew": boolean,"billing_period_code": string | null,"created_at": string,"ends_at": string | null,"grace_ends_at": string | null,"id": string,"read_only_started_at": string | null,"starts_at": string,"subscription_plan_id": string,"subscription_status_code": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_renew"?: boolean,"billing_period_code"?: string | null,"created_at"?: string,"ends_at"?: string | null,"grace_ends_at"?: string | null,"id"?: string,"read_only_started_at"?: string | null,"starts_at"?: string,"subscription_plan_id": string,"subscription_status_code": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "auto_renew"?: boolean,"billing_period_code"?: string | null,"created_at"?: string,"ends_at"?: string | null,"grace_ends_at"?: string | null,"id"?: string,"read_only_started_at"?: string | null,"starts_at"?: string,"subscription_plan_id"?: string,"subscription_status_code"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_subscription_plan_id_fkey"
      columns: ["subscription_plan_id"]
isOneToOne: false
      referencedRelation: "subscription_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"suppliers": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"credit_limit_amount": number | null,"credit_limit_currency_code": string | null,"email": string | null,"id": string,"internal_branch_id": string | null,"internal_department_id": string | null,"is_archived": boolean,"is_internal": boolean,"name": string,"payment_term_code": string | null,"phone": string | null,"supplier_type_code": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"email"?: string | null,"id"?: string,"internal_branch_id"?: string | null,"internal_department_id"?: string | null,"is_archived"?: boolean,"is_internal"?: boolean,"name": string,"payment_term_code"?: string | null,"phone"?: string | null,"supplier_type_code": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"email"?: string | null,"id"?: string,"internal_branch_id"?: string | null,"internal_department_id"?: string | null,"is_archived"?: boolean,"is_internal"?: boolean,"name"?: string,"payment_term_code"?: string | null,"phone"?: string | null,"supplier_type_code"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suppliers_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "suppliers_credit_limit_currency_code_fkey"
      columns: ["credit_limit_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "suppliers_internal_branch_id_fkey"
      columns: ["tenant_id","internal_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "suppliers_internal_department_id_fkey"
      columns: ["tenant_id","internal_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "suppliers_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"description": string | null,"due_at": string | null,"id": string,"is_archived": boolean,"owner_branch_id": string,"owner_department_id": string,"owner_user_id": string,"priority_code": string | null,"related_entity_id": string | null,"related_entity_type": string | null,"task_status_code": string,"task_type_code": string,"tenant_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_at"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id": string,"owner_department_id": string,"owner_user_id": string,"priority_code"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"task_status_code": string,"task_type_code": string,"tenant_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_at"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string,"owner_department_id"?: string,"owner_user_id"?: string,"priority_code"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"task_status_code"?: string,"task_type_code"?: string,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_archived_by_fkey"
      columns: ["tenant_id","archived_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tasks_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tasks_owner_branch_id_fkey"
      columns: ["tenant_id","owner_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tasks_owner_department_id_fkey"
      columns: ["tenant_id","owner_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tasks_owner_user_id_fkey"
      columns: ["tenant_id","owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tasks_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenant_features": {
                  Row: {
                    "created_at": string,"created_by": string | null,"group_code": string | null,"id": string,"is_enabled": boolean,"permission_id": string,"tenant_id": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"group_code"?: string | null,"id"?: string,"is_enabled"?: boolean,"permission_id": string,"tenant_id": string,"updated_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"group_code"?: string | null,"id"?: string,"is_enabled"?: boolean,"permission_id"?: string,"tenant_id"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenant_features_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tenant_features_permission_id_fkey"
      columns: ["permission_id"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tenant_features_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenant_license_activations": {
                  Row: {
                    "auto_renew": boolean,"billing_period_code": string,"consumed_at": string | null,"consumed_by": string | null,"expires_at": string,"id": string,"issued_at": string,"issued_note": string | null,"plan_code": string,"revoked_at": string | null,"revoked_reason": string | null,"tenant_id": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_renew"?: boolean,"billing_period_code": string,"consumed_at"?: string | null,"consumed_by"?: string | null,"expires_at": string,"id"?: string,"issued_at"?: string,"issued_note"?: string | null,"plan_code": string,"revoked_at"?: string | null,"revoked_reason"?: string | null,"tenant_id": string,"token_hash": string
                  }
                  Update: {
                    "auto_renew"?: boolean,"billing_period_code"?: string,"consumed_at"?: string | null,"consumed_by"?: string | null,"expires_at"?: string,"id"?: string,"issued_at"?: string,"issued_note"?: string | null,"plan_code"?: string,"revoked_at"?: string | null,"revoked_reason"?: string | null,"tenant_id"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenant_license_activations_consumed_by_fkey"
      columns: ["tenant_id","consumed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tenant_license_activations_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenant_settings": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expiry_lead_days": (number)[],"id": string,"licence_number": string | null,"logo_path": string | null,"minimum_markup_percent": number | null,"payment_lead_days": number,"quotation_lead_days": number,"tenant_id": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"minimum_markup_percent"?: number | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id": string,"updated_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"minimum_markup_percent"?: number | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenant_settings_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "tenant_settings_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: true
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenants": {
                  Row: {
                    "created_at": string,"default_currency_code": string | null,"id": string,"legal_name": string | null,"name": string,"primary_email": string | null,"primary_phone": string | null,"slug": string,"status": string,"trial_ends_at": string | null,"trial_started_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_currency_code"?: string | null,"id"?: string,"legal_name"?: string | null,"name": string,"primary_email"?: string | null,"primary_phone"?: string | null,"slug": string,"status": string,"trial_ends_at"?: string | null,"trial_started_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_currency_code"?: string | null,"id"?: string,"legal_name"?: string | null,"name"?: string,"primary_email"?: string | null,"primary_phone"?: string | null,"slug"?: string,"status"?: string,"trial_ends_at"?: string | null,"trial_started_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenants_default_currency_code_fkey"
      columns: ["default_currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    }
                  ]
                },"totp_enrollments": {
                  Row: {
                    "auth_user_id": string,"created_at": string,"enrolled_at": string,"id": string,"is_active": boolean,"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id": string,"created_at"?: string,"enrolled_at"?: string,"id"?: string,"is_active"?: boolean,"revoked_at"?: string | null
                  }
                  Update: {
                    "auth_user_id"?: string,"created_at"?: string,"enrolled_at"?: string,"id"?: string,"is_active"?: boolean,"revoked_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"trip_links": {
                  Row: {
                    "booking_id": string,"code_hash": string,"created_at": string,"created_by": string | null,"ends_at": string,"id": string,"stopped_at": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": string,"code_hash": string,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"id"?: string,"stopped_at"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "booking_id"?: string,"code_hash"?: string,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"id"?: string,"stopped_at"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_links_booking_fkey"
      columns: ["tenant_id","booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "trip_links_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "trip_links_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_package_lines": {
                  Row: {
                    "description": string | null,"id": string,"package_id": string,"price_per_person": number,"program_category_code": string | null,"service_type_code": string,"sort_order": number,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"id"?: string,"package_id": string,"price_per_person": number,"program_category_code"?: string | null,"service_type_code": string,"sort_order": number,"tenant_id": string
                  }
                  Update: {
                    "description"?: string | null,"id"?: string,"package_id"?: string,"price_per_person"?: number,"program_category_code"?: string | null,"service_type_code"?: string,"sort_order"?: number,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_package_lines_package_fkey"
      columns: ["tenant_id","package_id"]
isOneToOne: false
      referencedRelation: "trip_packages"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "trip_package_lines_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_packages": {
                  Row: {
                    "created_at": string,"created_by": string | null,"currency_code": string,"id": string,"is_active": boolean,"name": string,"nights": number,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"currency_code": string,"id"?: string,"is_active"?: boolean,"name": string,"nights": number,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"nights"?: number,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_packages_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "trip_packages_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "trip_packages_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"trusted_devices": {
                  Row: {
                    "auth_user_id": string,"created_at": string,"device_identifier": string,"first_seen_at": string,"id": string,"last_seen_at": string,"revoked_at": string | null,"status_code": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id": string,"created_at"?: string,"device_identifier": string,"first_seen_at"?: string,"id"?: string,"last_seen_at"?: string,"revoked_at"?: string | null,"status_code": string,"verified_at"?: string | null
                  }
                  Update: {
                    "auth_user_id"?: string,"created_at"?: string,"device_identifier"?: string,"first_seen_at"?: string,"id"?: string,"last_seen_at"?: string,"revoked_at"?: string | null,"status_code"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"usage_counters": {
                  Row: {
                    "id": string,"limit_value": number | null,"period_end": string,"period_start": string,"tenant_id": string,"updated_at": string,"usage_metric_code": string,"used_value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"limit_value"?: number | null,"period_end": string,"period_start": string,"tenant_id": string,"updated_at"?: string,"usage_metric_code": string,"used_value"?: number
                  }
                  Update: {
                    "id"?: string,"limit_value"?: number | null,"period_end"?: string,"period_start"?: string,"tenant_id"?: string,"updated_at"?: string,"usage_metric_code"?: string,"used_value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "usage_counters_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"user_branch_assignments": {
                  Row: {
                    "branch_id": string,"created_at": string,"created_by": string | null,"department_id": string | null,"ends_at": string | null,"id": string,"is_primary": boolean,"reason": string | null,"starts_at": string,"tenant_id": string,"transfer_type_code": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"created_at"?: string,"created_by"?: string | null,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_primary"?: boolean,"reason"?: string | null,"starts_at"?: string,"tenant_id": string,"transfer_type_code"?: string | null,"user_id": string
                  }
                  Update: {
                    "branch_id"?: string,"created_at"?: string,"created_by"?: string | null,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_primary"?: boolean,"reason"?: string | null,"starts_at"?: string,"tenant_id"?: string,"transfer_type_code"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_branch_assignments_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "user_branch_assignments_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "user_branch_assignments_department_id_fkey"
      columns: ["tenant_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "user_branch_assignments_department_in_branch_fkey"
      columns: ["tenant_id","branch_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","branch_id","id"]
    },{
      foreignKeyName: "user_branch_assignments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_branch_assignments_user_id_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"user_permission_grants": {
                  Row: {
                    "created_at": string,"created_by": string | null,"effect": string,"ends_at": string | null,"id": string,"is_active": boolean,"permission_id": string,"reason": string | null,"starts_at": string,"tenant_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"effect": string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"permission_id": string,"reason"?: string | null,"starts_at"?: string,"tenant_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"effect"?: string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"permission_id"?: string,"reason"?: string | null,"starts_at"?: string,"tenant_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_permission_grants_created_by_fkey"
      columns: ["tenant_id","created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "user_permission_grants_permission_id_fkey"
      columns: ["permission_id"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_permission_grants_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_permission_grants_user_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"user_reminder_preferences": {
                  Row: {
                    "created_at": string,"id": string,"is_enabled": boolean,"notification_type_code": string,"tenant_id": string,"updated_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_enabled": boolean,"notification_type_code": string,"tenant_id": string,"updated_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_enabled"?: boolean,"notification_type_code"?: string,"tenant_id"?: string,"updated_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_reminder_preferences_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_reminder_preferences_user_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"user_role_assignments": {
                  Row: {
                    "assigned_by": string | null,"branch_id": string | null,"created_at": string,"department_id": string | null,"ends_at": string | null,"id": string,"is_active": boolean,"role_id": string,"scope_type": string,"starts_at": string,"tenant_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"role_id": string,"scope_type": string,"starts_at"?: string,"tenant_id": string,"user_id": string
                  }
                  Update: {
                    "assigned_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"role_id"?: string,"scope_type"?: string,"starts_at"?: string,"tenant_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_role_assignments_assigned_by_fkey"
      columns: ["tenant_id","assigned_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "user_role_assignments_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "user_role_assignments_department_id_fkey"
      columns: ["tenant_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "user_role_assignments_department_in_branch_fkey"
      columns: ["tenant_id","branch_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","branch_id","id"]
    },{
      foreignKeyName: "user_role_assignments_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_role_assignments_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_role_assignments_user_id_fkey"
      columns: ["tenant_id","user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"users": {
                  Row: {
                    "auth_user_id": string | null,"created_at": string,"email": string,"full_name": string,"id": string,"is_active": boolean,"is_platform_user": boolean,"phone": string | null,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id"?: string | null,"created_at"?: string,"email": string,"full_name": string,"id"?: string,"is_active"?: boolean,"is_platform_user"?: boolean,"phone"?: string | null,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "auth_user_id"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"is_platform_user"?: boolean,"phone"?: string | null,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "users_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "booking_item_profit": {
                  Row: {
                    "booking_id": string,"booking_item_id": string,"cost_amount": number | null,"cost_locked": boolean | null,"currency_code": string | null,"profit": number | null,"selling_amount": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"booking_pipeline": {
                  Row: {
                    "booking_count": number | null,"booking_status_code": string,"branch_id": string,"owner_user_id": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"company_asset_register": {
                  Row: {
                    "asset_kind": string,"asset_type": string,"branch_id": string | null,"cost_permitted": boolean | null,"created_at": string,"currency_code": string | null,"ends_on": string | null,"id": string,"name": string,"purchase_amount": number | null,"purchase_date": string | null,"starts_on": string | null,"status": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "company_assets_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "company_assets_currency_code_fkey"
      columns: ["currency_code"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "company_assets_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_debt_age": {
                  Row: {
                    "currency_code": string | null,"customer_id": string,"full_name": string,"late_1_30": number | null,"late_31_60": number | null,"late_61_90": number | null,"late_over_90": number | null,"not_late": number | null,"oldest_due_date": string | null,"other_amount": number | null,"outstanding_balance": number | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"customer_outstanding": {
                  Row: {
                    "currency_code": string | null,"customer_id": string,"full_name": string,"invoiced_amount": number | null,"outstanding_balance": number | null,"paid_amount": number | null,"refunded_amount": number | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"lead_performance": {
                  Row: {
                    "expected_value_total": number | null,"lead_count": number | null,"lead_source_code": string,"lead_status_code": string,"owner_user_id": string | null,"requested_service_type_code": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"leads_with_follow_up": {
                  Row: {
                    "assigned_user_id": string | null,"attribution_click_id": string | null,"branch_id": string,"closed_at": string | null,"closure_reason_code": string | null,"created_at": string,"customer_id": string | null,"customer_name_snapshot": string | null,"customer_phone_snapshot": string | null,"department_id": string,"expected_value": number | null,"follow_up_due_at": string | null,"id": string,"is_archived": boolean,"last_contact_at": string | null,"lead_source_code": string,"lead_status_code": string,"priority_code": string | null,"requested_service_type_code": string | null,"tenant_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "leads_assigned_user_id_fkey"
      columns: ["tenant_id","assigned_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_attribution_click_id_fkey"
      columns: ["tenant_id","attribution_click_id"]
isOneToOne: false
      referencedRelation: "attribution_clicks"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_branch_id_fkey"
      columns: ["tenant_id","branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_customer_id_fkey"
      columns: ["tenant_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_department_id_fkey"
      columns: ["tenant_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "leads_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"my_sales_performance": {
                  Row: {
                    "base_status_code": string,"booking_id": string,"booking_item_id": string,"booking_reference": string | null,"booking_title": string | null,"company_profit": number | null,"cost_amount": number | null,"currency_code": string,"customer_id": string | null,"customer_name": string | null,"employee_commission": number | null,"gross_profit": number | null,"sales_owner_user_id": string | null,"selling_amount": number | null,"service_type_code": string,"sold_at": string,"supplier_id": string | null,"supplier_name": string | null,"supplier_type_code": string | null,"tenant_id": string,"travel_end_date": string | null,"travel_start_date": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"sales_activity": {
                  Row: {
                    "activity_date": string | null,"bookings_created": number | null,"branch_id": string,"owner_user_id": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"subscription_state": {
                  Row: {
                    "ends_at": string | null,"grace_ends_at": string | null,"plan_code": string,"plan_name": string,"read_only_started_at": string | null,"starts_at": string,"subscription_id": string,"subscription_plan_id": string,"subscription_status_code": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"supplier_outstanding": {
                  Row: {
                    "cost_amount": number | null,"currency_code": string | null,"outstanding_payable": number | null,"paid_amount": number | null,"supplier_id": string,"supplier_name": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "account_statement":
{ Args: { "p_currency_code"?: string,"p_from"?: string,"p_party": string,"p_party_id": string,"p_to"?: string }; Returns: {
              "balance": number,"credit": number,"debit": number,"entry_date": string,"entry_type": string,"line_no": number,"reference": string,"source_id": string
            }[]
                           },
"activate_membership":
{ Args: Record<PropertyKey, never>; Returns: {
              "is_active": boolean,"membership_id": string,"tenant_id": string,"tenant_name": string
            }[]
                           },
"activity_log":
{ Args: { "p_before"?: number,"p_entity_id"?: string,"p_entity_type"?: string,"p_event_type_code"?: string,"p_from"?: string,"p_limit"?: number,"p_to"?: string,"p_user_id"?: string }; Returns: {
              "actor_name": string,"actor_user_id": string,"created_at": string,"entity_id": string,"entity_type": string,"event_type_code": string,"new_state": string,"previous_state": string,"reason": string,"seq": number,"severity_code": string
            }[]
                           },
"add_customer_contact_method":
{ Args: { "p_contact_method_type_code": string,"p_customer_id": string,"p_is_primary"?: boolean,"p_value": string }; Returns: string
                           },
"add_customer_note":
{ Args: { "p_customer_id": string,"p_idempotency_key"?: string,"p_is_confidential"?: boolean,"p_is_pinned"?: boolean,"p_note_text": string }; Returns: string
                           },
"add_customer_tag":
{ Args: { "p_customer_id": string,"p_tag_code": string }; Returns: string
                           },
"add_document_version":
{ Args: { "p_document_id": string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_idempotency_key"?: string }; Returns: string
                           },
"add_lead_tag":
{ Args: { "p_lead_id": string,"p_tag_code": string }; Returns: string
                           },
"add_package_to_quotation":
{ Args: { "p_lines_seen": number,"p_package_id": string,"p_package_seen": string,"p_quotation_id": string,"p_travellers": number }; Returns: number
                           },
"add_quotation_item":
{ Args: { "p_description"?: string,"p_program_category_code"?: string,"p_quantity"?: number,"p_quotation_id": string,"p_service_type_code": string,"p_unit_price": number }; Returns: string
                           },
"add_quotation_lines_to_booking":
{ Args: { "p_booking_id": string,"p_lines"?: (string)[] }; Returns: number
                           },
"advance_booking":
{ Args: { "p_booking_id": string,"p_reason"?: string,"p_to_status": string }; Returns: string
                           },
"advance_booking_item":
{ Args: { "p_booking_item_id": string,"p_cancellation_reason_code"?: string,"p_reason"?: string,"p_sub_status_code"?: string,"p_to_status": string }; Returns: string
                           },
"advance_complaint":
{ Args: { "p_complaint_id": string,"p_reason"?: string,"p_to_status": string }; Returns: undefined
                           },
"advance_conversation":
{ Args: { "p_conversation_id": string,"p_reason"?: string,"p_to_status": string }; Returns: undefined
                           },
"advance_lead":
{ Args: { "p_closure_reason_code"?: string,"p_lead_id": string,"p_reason"?: string,"p_to_status": string }; Returns: string
                           },
"advance_marketing_campaign":
{ Args: { "p_campaign_id": string,"p_reason"?: string,"p_to_status": string }; Returns: undefined
                           },
"advance_quotation":
{ Args: { "p_quotation_id": string,"p_reason"?: string,"p_to_status": string }; Returns: string
                           },
"advance_refund":
{ Args: { "p_exchange_rate_id"?: string,"p_financial_account_id"?: string,"p_reason"?: string,"p_refund_id": string,"p_seen_updated_at"?: string,"p_to_status": string }; Returns: string
                           },
"advance_service_request":
{ Args: { "p_reason"?: string,"p_service_request_id": string,"p_to_status": string }; Returns: undefined
                           },
"advance_task":
{ Args: { "p_reason"?: string,"p_task_id": string,"p_to_status": string }; Returns: undefined
                           },
"archive_customer_segment":
{ Args: { "p_segment_id": string }; Returns: undefined
                           },
"archive_document":
{ Args: { "p_document_id": string,"p_reason": string }; Returns: string
                           },
"assign_lead":
{ Args: { "p_assignee_user_id": string,"p_lead_id": string,"p_reason"?: string }; Returns: string
                           },
"assign_lead_round_robin":
{ Args: { "p_lead_id": string,"p_reason"?: string }; Returns: string
                           },
"assign_task":
{ Args: { "p_owner_branch_id"?: string,"p_owner_department_id"?: string,"p_owner_user_id": string,"p_reason"?: string,"p_task_id": string }; Returns: undefined
                           },
"assign_user_branch":
{ Args: { "p_branch_id": string,"p_department_id"?: string,"p_is_primary"?: boolean,"p_transfer_type_code"?: string,"p_user_id": string }; Returns: string
                           },
"assign_user_role":
{ Args: { "p_branch_id"?: string,"p_department_id"?: string,"p_role_code": string,"p_scope_type"?: string,"p_user_id": string }; Returns: string
                           },
"booking_departure_checklist":
{ Args: { "p_booking_id": string }; Returns: {
              "amount": number,"booking_item_id": string,"check_code": string,"currency_code": string,"is_ok": boolean,"passenger_id": string,"passenger_name": string,"reason_code": string,"reference": string,"relevant_on": string
            }[]
                           },
"booking_message_number":
{ Args: { "p_booking_id": string,"p_customer_id": string }; Returns: string
                           },
"booking_payment_schedule":
{ Args: { "p_booking_id": string }; Returns: {
              "currency_code": string,"due_date": string,"invoice_id": string,"invoice_number": string,"is_overdue": boolean,"outstanding_amount": number,"paid_amount": number,"status_code": string,"total_amount": number
            }[]
                           },
"booking_readiness":
{ Args: { "p_booking_id": string }; Returns: {
              "booking_id": string,"lines": Json,"open_count": number,"state_code": string,"travel_on": string,"unseen_count": number
            }[]
                           },
"bookings_readiness":
{ Args: { "p_booking_ids": (string)[] }; Returns: {
              "booking_id": string,"open_count": number,"state_code": string,"travel_on": string,"unseen_count": number
            }[]
                           },
"cancel_with_supplier_penalty":
{ Args: { "p_booking_item_id": string,"p_cancellation_reason_code"?: string,"p_customer_refund": number,"p_reason"?: string,"p_refund_reason_code"?: string,"p_supplier_refund": number }; Returns: number
                           },
"cancellation_settlement":
{ Args: { "p_booking_id": string }; Returns: {
              "agency_result": number,"base_status_code": string,"booking_item_id": string,"cost_amount": number,"currency_code": string,"customer_refund": number,"selling_amount": number,"supplier_penalty": number,"supplier_refund": number
            }[]
                           },
"claim_storage_actions":
{ Args: { "p_limit"?: number }; Returns: {
              "action_code": string,"attempt_count": number,"finding_id": string,"storage_path": string,"tenant_id": string
            }[]
                           },
"clear_unclaimed_password":
{ Args: { "p_auth_user_id": string }; Returns: boolean
                           },
"confirm_document_file":
{ Args: { "p_version_id": string }; Returns: string
                           },
"convert_lead":
{ Args: { "p_customer_id"?: string,"p_lead_id": string,"p_reason"?: string }; Returns: string
                           },
"copy_quotation":
{ Args: { "p_currency_code": string,"p_customer_id": string,"p_idempotency_key"?: string,"p_lines": Json,"p_quotation_id": string,"p_valid_until"?: string }; Returns: string
                           },
"correct_passenger_manifest":
{ Args: { "p_booking_item_passenger_id": string,"p_new_passenger_id": string,"p_reason": string }; Returns: undefined
                           },
"correct_quotation_item":
{ Args: { "p_description"?: string,"p_quantity": number,"p_quotation_item_id": string,"p_unit_price": number }; Returns: string
                           },
"create_booking":
{ Args: { "p_booking_reference"?: string,"p_branch_id"?: string,"p_customer_id"?: string,"p_department_id"?: string,"p_destination_city"?: string,"p_destination_country_code"?: string,"p_lead_id"?: string,"p_quotation_id"?: string,"p_title"?: string,"p_travel_end_date"?: string,"p_travel_start_date"?: string }; Returns: string
                           },
"create_booking_item":
{ Args: { "p_booking_id": string,"p_cost_amount"?: number,"p_currency_code": string,"p_finance_approval_required"?: boolean,"p_selling_amount"?: number,"p_service_type_code": string,"p_sub_status_code"?: string,"p_supplier_id"?: string }; Returns: string
                           },
"create_branch":
{ Args: { "p_address"?: string,"p_branch_type"?: string,"p_name": string,"p_primary_phone"?: string,"p_slug": string }; Returns: string
                           },
"create_complaint":
{ Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_complaint_category_code": string,"p_complaint_severity_code"?: string,"p_customer_id": string,"p_description"?: string,"p_title": string }; Returns: string
                           },
"create_customer":
{ Args: { "p_allow_duplicate"?: boolean,"p_branch_id"?: string,"p_company_name"?: string,"p_customer_type_code": string,"p_family_name"?: string,"p_first_name"?: string,"p_full_name": string,"p_idempotency_key"?: string,"p_marketing_opt_in"?: boolean,"p_preferred_contact_method_code"?: string,"p_preferred_language_code"?: string,"p_primary_email"?: string,"p_primary_phone"?: string,"p_whatsapp"?: string }; Returns: string
                           },
"create_department":
{ Args: { "p_branch_id": string,"p_department_type_code": string,"p_name": string }; Returns: string
                           },
"create_instalment_plan":
{ Args: { "p_booking_id": string,"p_currency_code": string,"p_instalments": Json }; Returns: number
                           },
"create_invoice":
{ Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_due_date"?: string,"p_idempotency_key"?: string,"p_invoice_date"?: string,"p_total_amount": number }; Returns: string
                           },
"create_journal_entry":
{ Args: { "p_description": string,"p_entry_date": string,"p_lines": Json,"p_source_entity_id"?: string,"p_source_type_code": string }; Returns: string
                           },
"create_lead":
{ Args: { "p_branch_id": string,"p_customer_id"?: string,"p_customer_name"?: string,"p_customer_phone"?: string,"p_department_id": string,"p_expected_value"?: number,"p_idempotency_key"?: string,"p_lead_source_code": string,"p_priority_code"?: string,"p_requested_service_type_code"?: string,"p_source_payload"?: Json,"p_title": string }; Returns: string
                           },
"create_marketing_campaign":
{ Args: { "p_campaign_name": string,"p_external_campaign_id"?: string,"p_platform_code": string,"p_started_at"?: string }; Returns: string
                           },
"create_passenger":
{ Args: { "p_customer_id"?: string,"p_date_of_birth"?: string,"p_family_name": string,"p_first_name": string,"p_full_name"?: string,"p_nationality_code"?: string,"p_passenger_type_code"?: string,"p_passport_expiry_date"?: string,"p_passport_issue_date"?: string,"p_passport_issuing_country_code"?: string,"p_passport_number"?: string,"p_relationship_to_customer_code"?: string }; Returns: string
                           },
"create_quotation":
{ Args: { "p_currency_code": string,"p_customer_id": string,"p_idempotency_key"?: string,"p_lead_id"?: string,"p_quotation_number"?: string,"p_valid_until"?: string }; Returns: string
                           },
"create_service_request":
{ Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_customer_id": string,"p_description"?: string,"p_service_request_severity_code"?: string,"p_service_request_type_code": string,"p_title": string }; Returns: string
                           },
"create_supplier":
{ Args: { "p_credit_limit_amount"?: number,"p_credit_limit_currency_code"?: string,"p_email"?: string,"p_name": string,"p_payment_term_code"?: string,"p_phone"?: string,"p_supplier_type_code": string }; Returns: string
                           },
"create_task":
{ Args: { "p_description"?: string,"p_due_at"?: string,"p_idempotency_key"?: string,"p_owner_branch_id"?: string,"p_owner_department_id"?: string,"p_owner_user_id"?: string,"p_priority_code"?: string,"p_related_entity_id"?: string,"p_related_entity_type"?: string,"p_task_type_code": string,"p_title": string }; Returns: string
                           },
"create_tenant_user":
{ Args: { "p_auth_user_id"?: string,"p_email": string,"p_full_name": string,"p_phone"?: string }; Returns: string
                           },
"create_trip_link":
{ Args: { "p_booking_id": string,"p_ends_on"?: string }; Returns: string
                           },
"current_placement":
{ Args: Record<PropertyKey, never>; Returns: {
              "branch_id": string,"department_id": string
            }[]
                           },
"customer_credit":
{ Args: { "p_customer_id": string }; Returns: {
              "credit_limit_amount": number,"credit_limit_currency_code": string,"exposure": number,"may_view": boolean,"over_limit": boolean,"unconvertible_currencies": (string)[]
            }[]
                           },
"customer_timeline":
{ Args: { "p_customer_id": string }; Returns: {
              "actor_user_id": string,"entity_id": string,"entity_type": string,"event_type_code": string,"new_state": string,"occurred_at": string,"payload": Json,"previous_state": string,"reason": string,"seq": number
            }[]
                           },
"daily_cash_summary":
{ Args: { "p_date"?: string }; Returns: {
              "branch_id": string,"branch_name": string,"currency_code": string,"customer_received": number,"customer_refunded": number,"entry_count": number,"expenses_paid": number,"net": number,"supplier_paid": number,"supplier_refunded": number
            }[]
                           },
"effective_permissions":
{ Args: { "p_user_id"?: string }; Returns: {
              "action_kind": string,"capability_group": string,"effective": boolean,"from_role": boolean,"permission_key": string,"plan_allows": boolean,"user_deny": boolean,"user_grant": boolean
            }[]
                           },
"end_user_branch":
{ Args: { "p_assignment_id": string }; Returns: undefined
                           },
"expiring_documents":
{ Args: { "p_within_days"?: number }; Returns: {
              "days_until_expiry": number,"document_id": string,"document_type_code": string,"expires_at": string,"is_confidential": boolean,"title": string
            }[]
                           },
"feature_catalog":
{ Args: Record<PropertyKey, never>; Returns: {
              "built_in_group": string,"can_switch_off": boolean,"group_code": string,"is_enabled": boolean,"permission_key": string,"plan_allows": boolean
            }[]
                           },
"feature_group_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "code": string,"is_active": boolean,"is_built_in": boolean,"name": string,"sort_order": number
            }[]
                           },
"financial_account_balances":
{ Args: Record<PropertyKey, never>; Returns: {
              "balance": number,"currency_code": string,"financial_account_id": string,"financial_account_type_code": string,"is_active": boolean,"last_at": string,"money_in": number,"money_out": number,"movements": number,"name": string,"opening_balance": number,"statement_balance": number,"unseen": number
            }[]
                           },
"financial_account_movements":
{ Args: { "p_financial_account_id"?: string,"p_from"?: string,"p_to"?: string,"p_unseen_only"?: boolean }; Returns: Json
                           },
"financial_documents":
{ Args: Record<PropertyKey, never>; Returns: {
              "document_id": string,"document_type_code": string,"invoice_id": string,"is_confidential": boolean,"lifecycle_status_code": string,"receipt_id": string,"title": string
            }[]
                           },
"find_customer_duplicates":
{ Args: { "p_document_number"?: string,"p_email"?: string,"p_passport_number"?: string,"p_phone"?: string,"p_whatsapp"?: string }; Returns: {
              "customer_id": string,"full_name": string,"matched_signal_type": string,"matched_value": string
            }[]
                           },
"grant_user_permission":
{ Args: { "p_effect"?: string,"p_ends_at"?: string,"p_permission_key": string,"p_user_id": string }; Returns: string
                           },
"hand_over_work":
{ Args: { "p_from_user_id": string,"p_reason": string,"p_to_user_id": string }; Returns: number
                           },
"issue_invoice":
{ Args: { "p_invoice_id": string,"p_reason"?: string }; Returns: string
                           },
"issue_receipt":
{ Args: { "p_payment_id": string }; Returns: string
                           },
"lead_booking_readiness":
{ Args: { "p_lead_id": string }; Returns: {
              "assigned_user_id": string,"branch_id": string,"customer_id": string,"department_id": string,"expected_value": number,"is_ready": boolean,"lead_id": string,"lead_status_code": string,"reason": string,"reason_code": string,"requested_service_type_code": string,"title": string
            }[]
                           },
"lead_conversion_report":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "booked_leads": number,"conversion_rate": number,"lead_source_code": string,"leads": number,"month_start": string,"paid_by_currency": Json,"quoted_leads": number
            }[]
                           },
"lead_origin":
{ Args: { "p_lead_id": string }; Returns: {
              "assignment_count": number,"current_user_id": string,"first_assigned_at": string,"first_user_id": string
            }[]
                           },
"lead_timeline":
{ Args: { "p_lead_id": string }; Returns: {
              "actor_user_id": string,"entity_id": string,"entity_type": string,"event_type_code": string,"new_state": string,"occurred_at": string,"payload": Json,"previous_state": string,"reason": string,"seq": number
            }[]
                           },
"link_internal_supplier":
{ Args: { "p_booking_item_id": string,"p_provider_branch_id": string,"p_provider_department_id": string,"p_reason"?: string }; Returns: string
                           },
"link_passenger_to_booking_item":
{ Args: { "p_booking_item_id": string,"p_cost_amount_override"?: number,"p_passenger_id": string,"p_selling_amount_override"?: number }; Returns: string
                           },
"list_values":
{ Args: Record<PropertyKey, never>; Returns: {
              "code": string,"is_active": boolean,"is_built_in": boolean,"is_changed": boolean,"label": string,"list_code": string,"list_name": string,"sort_order": number
            }[]
                           },
"margin_report":
{ Args: { "p_branch_id"?: string,"p_by": string,"p_from"?: string,"p_to"?: string }; Returns: {
              "commission_total": number,"company_profit": number,"cost_total": number,"currency_code": string,"gross_profit": number,"group_key": string,"group_label": string,"item_count": number,"selling_total": number
            }[]
                           },
"mark_statement_lines":
{ Args: { "p_financial_account_id": string,"p_lines": Json,"p_statement_date"?: string }; Returns: number
                           },
"merge_customer_identity":
{ Args: { "p_reason"?: string,"p_source_customer_id": string,"p_target_customer_id": string }; Returns: string
                           },
"money_posting":
{ Args: { "p_id": string,"p_kind": string }; Returns: {
              "account_amount": number,"account_currency_code": string,"account_name": string,"exchange_rate_id": string,"financial_account_id": string,"statement_date": string
            }[]
                           },
"move_features":
{ Args: { "p_group_code": string,"p_permission_keys": (string)[] }; Returns: number
                           },
"my_commission_payouts":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "amount": number,"commission_month": string,"currency_code": string,"paid_at": string
            }[]
                           },
"my_memberships":
{ Args: Record<PropertyKey, never>; Returns: {
              "is_active": boolean,"membership_id": string,"tenant_id": string,"tenant_name": string
            }[]
                           },
"my_trusted_devices":
{ Args: Record<PropertyKey, never>; Returns: {
              "device_identifier": string,"first_seen_at": string,"id": string,"last_seen_at": string,"revoked_at": string,"status_code": string,"verified_at": string
            }[]
                           },
"open_work_counts":
{ Args: { "p_user_id": string }; Returns: {
              "kind": string,"open_count": number
            }[]
                           },
"pilgrimage_season_board":
{ Args: Record<PropertyKey, never>; Returns: {
              "arranging": number,"confirmed": number,"departs_from": string,"departs_to": string,"id": string,"places": number,"program_category_code": string,"season_label": string,"service_type_code": string,"source_reference": string,"undated": number,"unnamed": number
            }[]
                           },
"reassign_booking_item":
{ Args: { "p_booking_item_id": string,"p_operational_owner_user_id"?: string,"p_owner_user_id"?: string,"p_reason": string,"p_sales_owner_user_id"?: string }; Returns: undefined
                           },
"reassign_customer_branch":
{ Args: { "p_branch_id": string,"p_customer_id": string }; Returns: undefined
                           },
"reassign_lead":
{ Args: { "p_assignee_user_id": string,"p_lead_id": string,"p_reason"?: string }; Returns: string
                           },
"record_customer_consent":
{ Args: { "p_channel_code": string,"p_consent_status_code": string,"p_customer_id": string,"p_evidence"?: string,"p_idempotency_key"?: string,"p_purpose_code": string }; Returns: string
                           },
"record_lead_interaction":
{ Args: { "p_idempotency_key"?: string,"p_interaction_type_code": string,"p_lead_id": string,"p_metadata"?: Json,"p_summary"?: string }; Returns: string
                           },
"record_offline_conversion":
{ Args: { "p_attribution_click_id"?: string,"p_booking_id"?: string,"p_booking_item_id"?: string,"p_conversion_at"?: string,"p_conversion_event_type_code": string,"p_conversion_value"?: number,"p_currency_code"?: string,"p_lead_id"?: string,"p_marketing_campaign_id"?: string,"p_payment_id"?: string }; Returns: string
                           },
"record_payment":
{ Args: { "p_amount": number,"p_exchange_rate_id"?: string,"p_financial_account_id"?: string,"p_idempotency_key"?: string,"p_invoice_id": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string }; Returns: string
                           },
"record_refund":
{ Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_idempotency_key"?: string,"p_original_payment_id"?: string,"p_refund_reason_code": string }; Returns: string
                           },
"record_supplier_payment":
{ Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_exchange_rate_id"?: string,"p_financial_account_id"?: string,"p_idempotency_key"?: string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string,"p_supplier_id": string }; Returns: string
                           },
"record_trusted_device":
{ Args: { "p_device_identifier": string }; Returns: string
                           },
"redeem_license_token":
{ Args: { "p_token": string }; Returns: undefined
                           },
"remove_customer_tag":
{ Args: { "p_customer_id": string,"p_tag_code": string }; Returns: undefined
                           },
"remove_feature_group":
{ Args: { "p_code": string }; Returns: undefined
                           },
"remove_holiday":
{ Args: { "p_holiday_id": string }; Returns: string
                           },
"remove_lead_tag":
{ Args: { "p_lead_id": string,"p_tag_code": string }; Returns: undefined
                           },
"renew_quotation":
{ Args: { "p_quotation_id": string,"p_valid_until": string }; Returns: string
                           },
"request_finance_approval":
{ Args: { "p_booking_item_id": string,"p_reason"?: string }; Returns: string
                           },
"request_user_security_action":
{ Args: { "p_action": string,"p_reason"?: string,"p_user_id": string }; Returns: string
                           },
"resolve_storage_finding":
{ Args: { "p_finding_id": string,"p_note"?: string,"p_resolution_code": string }; Returns: string
                           },
"review_finance_approval":
{ Args: { "p_approval_request_id": string,"p_decision": string,"p_reason"?: string }; Returns: string
                           },
"revoke_trusted_device":
{ Args: { "p_device_id": string }; Returns: undefined
                           },
"revoke_user_permission":
{ Args: { "p_grant_id": string }; Returns: undefined
                           },
"revoke_user_role":
{ Args: { "p_assignment_id": string }; Returns: undefined
                           },
"sales_target_progress":
{ Args: { "p_month"?: string }; Returns: {
              "actual_amount": number,"currency_code": string,"employee_name": string,"item_count": number,"target_amount": number,"target_month": string,"user_id": string
            }[]
                           },
"save_customer_segment":
{ Args: { "p_destination_country_code"?: string,"p_last_trip_max_days"?: number,"p_last_trip_min_days"?: number,"p_min_spend"?: number,"p_name": string,"p_season_months"?: (number)[],"p_segment_id": string,"p_spend_currency_code"?: string,"p_tag_codes"?: (string)[] }; Returns: string
                           },
"save_feature_group":
{ Args: { "p_code": string,"p_name": string,"p_sort_order": number }; Returns: string
                           },
"save_list_value":
{ Args: { "p_code": string,"p_is_active": boolean,"p_label": string,"p_list_code": string,"p_sort_order": number }; Returns: string
                           },
"save_trip_package":
{ Args: { "p_currency_code": string,"p_is_active": boolean,"p_lines": Json,"p_name": string,"p_nights": number,"p_package_id": string,"p_seen_updated_at"?: string }; Returns: string
                           },
"scheduled_job_health":
{ Args: Record<PropertyKey, never>; Returns: {
              "finding_type_code": string,"job_name": string,"last_seen_at": string,"max_attempts": number,"oldest_open_age": string,"open_items": number,"tenants_affected": number
            }[]
                           },
"seed_default_chart_of_accounts":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"segment_customers":
{ Args: { "p_segment_id": string }; Returns: {
              "customer_id": string,"full_name": string,"last_trip_on": string,"marketing_opt_in": boolean,"primary_email": string,"primary_phone": string,"spend": number,"spend_currency_code": string
            }[]
                           },
"send_conversation_message":
{ Args: { "p_body"?: string,"p_conversation_id": string,"p_message_direction_code": string,"p_sender_type_code": string }; Returns: string
                           },
"set_branch_active":
{ Args: { "p_branch_id": string,"p_is_active": boolean }; Returns: undefined
                           },
"set_branch_hours":
{ Args: { "p_branch_id": string,"p_periods": Json }; Returns: number
                           },
"set_department_active":
{ Args: { "p_department_id": string,"p_is_active": boolean }; Returns: undefined
                           },
"set_document_legal_hold":
{ Args: { "p_active": boolean,"p_document_id": string,"p_reason": string }; Returns: undefined
                           },
"set_member_features":
{ Args: { "p_keys_off": (string)[],"p_keys_on": (string)[],"p_user_id": string }; Returns: number
                           },
"set_minimum_markup":
{ Args: { "p_percent"?: number }; Returns: undefined
                           },
"set_my_phone":
{ Args: { "p_phone": string }; Returns: undefined
                           },
"set_my_reminder_preference":
{ Args: { "p_is_enabled": boolean,"p_kind": string }; Returns: string
                           },
"set_sales_target":
{ Args: { "p_amount": number,"p_currency_code": string,"p_month": string,"p_user_id": string }; Returns: string
                           },
"set_tenant_settings":
{ Args: { "p_expiry_lead_days": (number)[],"p_licence_number": string,"p_logo_path": string,"p_payment_lead_days": number,"p_quotation_lead_days": number }; Returns: string
                           },
"set_user_active":
{ Args: { "p_is_active": boolean,"p_reason"?: string,"p_user_id": string }; Returns: undefined
                           },
"staff_agenda":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "agenda_on": string,"amount": number,"booking_id": string,"currency_code": string,"entity_id": string,"entity_type": string,"kind": string,"open_checks": number,"reference": string,"starts_at": string,"title": string
            }[]
                           },
"start_conversation":
{ Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_channel_code": string,"p_customer_id"?: string,"p_lead_id"?: string }; Returns: string
                           },
"stop_trip_links":
{ Args: { "p_booking_id": string }; Returns: number
                           },
"storage_action_backlog":
{ Args: Record<PropertyKey, never>; Returns: {
              "attempted_and_failed": number,"last_attempt_at": string,"oldest_pending_age": string,"pending_actions": number,"unresolved_findings": number
            }[]
                           },
"supplier_credit":
{ Args: { "p_supplier_id": string }; Returns: {
              "credit_limit_amount": number,"credit_limit_currency_code": string,"exposure_amount": number,"permitted": boolean,"threshold_exceeded": boolean,"unconvertible_currencies": (string)[]
            }[]
                           },
"switch_features":
{ Args: { "p_is_enabled": boolean,"p_permission_keys": (string)[] }; Returns: number
                           },
"team_sales_performance":
{ Args: { "p_branch_id"?: string,"p_from"?: string,"p_to"?: string }; Returns: {
              "commission_total": number,"company_profit": number,"cost_total": number,"currency_code": string,"gross_profit": number,"item_count": number,"sales_owner_user_id": string,"seller_name": string,"selling_total": number
            }[]
                           },
"tenant_capabilities":
{ Args: Record<PropertyKey, never>; Returns: {
              "feature_code": string,"is_enabled": boolean,"limit_value": number
            }[]
                           },
"trip_by_link":
{ Args: { "p_code": string }; Returns: Json
                           },
"update_branch":
{ Args: { "p_address": string,"p_branch_id": string,"p_branch_type": string,"p_name": string,"p_primary_phone": string }; Returns: undefined
                           },
"update_company_details":
{ Args: { "p_legal_name": string,"p_name": string,"p_primary_email": string,"p_primary_phone": string }; Returns: undefined
                           },
"update_department":
{ Args: { "p_department_id": string,"p_department_type_code": string,"p_name": string }; Returns: undefined
                           },
"update_tenant_user":
{ Args: { "p_full_name": string,"p_phone": string,"p_user_id": string }; Returns: undefined
                           },
"upload_document":
{ Args: { "p_document_type_code": string,"p_expires_at"?: string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_idempotency_key"?: string,"p_is_confidential"?: boolean,"p_link_target_id": string,"p_link_target_type": string,"p_title": string }; Returns: string
                           },
"upload_subscription_payment_proof":
{ Args: { "p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_note"?: string }; Returns: string
                           },
"visa_application_board":
{ Args: { "p_branch_id"?: string }; Returns: {
              "application_reference": string,"board_status": string,"booking_id": string,"booking_item_id": string,"booking_reference": string,"branch_id": string,"days_waiting": number,"destination_country_code": string,"expires_on": string,"issued_on": string,"passenger_id": string,"passenger_name": string,"submitted_on": string,"travel_start_date": string,"visa_application_id": string,"visa_type_code": string
            }[]
                           },
"void_invoice":
{ Args: { "p_invoice_id": string,"p_reason": string }; Returns: string
                           },
"withdraw_finance_approval":
{ Args: { "p_booking_item_id": string,"p_reason": string }; Returns: undefined
                           },
"workspace_dashboard":
{ Args: { "p_activity_since": string,"p_sales_since": string }; Returns: {
              "amount": number,"code": string,"day": string,"item_count": number,"mine_count": number,"section": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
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
  "public": {
          Enums: {
            
          }
        }
} as const
