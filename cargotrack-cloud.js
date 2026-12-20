/* CargoTrack V6 — adaptateur cloud Supabase (module ES).
 * Usage : import { createCargoTrackCloud } from './backend/cargotrack-cloud.js'
 * Ne jamais placer une clé service_role dans le navigateur.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export function createCargoTrackCloud({ url, anonKey }) {
  if (!url || !anonKey) throw new Error('URL Supabase et clé publique requises.');
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  async function checked(query) {
    const { data, error } = await query;
    if (error) throw new Error(error.message || 'Erreur du service CargoTrack.');
    return data;
  }

  return {
    client: supabase,
    async signUp({ email, password }) {
      if (!email || !password || password.length < 10) throw new Error('Adresse e-mail et mot de passe de 10 caractères minimum requis.');
      return checked(supabase.auth.signUp({ email, password }));
    },
    async signIn({ email, password }) {
      return checked(supabase.auth.signInWithPassword({ email, password }));
    },
    async signOut() { return checked(supabase.auth.signOut()); },
    async currentUser() {
      const result = await checked(supabase.auth.getUser());
      return result.user || null;
    },
    async getSession() {
      const result = await checked(supabase.auth.getSession());
      return result.session || null;
    },
    async createOrganization(name) {
      return checked(supabase.rpc('create_organization', { p_name: name }));
    },
    async listOrganizations() {
      return checked(supabase.from('organization_members')
        .select('role, organizations(id,name,created_at)')
        .order('created_at', { referencedTable: 'organizations', ascending: false }));
    },
    async createShipment(input) {
      const args = {
        p_organization_id: input.organizationId,
        p_recipient_name: input.recipientName || null,
        p_recipient_email: input.recipientEmail || null,
        p_description: input.description || null,
        p_transport_mode: input.transportMode,
        p_origin: input.origin,
        p_destination: input.destination,
        p_status: input.status || 'En préparation',
        p_estimated_delivery: input.estimatedDelivery || null,
        p_first_event: input.firstEvent,
        p_first_location: input.firstLocation,
        p_event_at: input.eventAt || new Date().toISOString()
      };
      const rows = await checked(supabase.rpc('create_shipment', args));
      return Array.isArray(rows) ? rows[0] : rows;
    },
    async listShipments(organizationId) {
      const rows = await checked(supabase.from('shipments')
        .select('id,organization_id,tracking_code,recipient_name,recipient_email,description,transport_mode,origin,destination,status,estimated_delivery,created_at,updated_at,organizations(name),tracking_events(id,event_name,location,transport_mode,notes,event_at,created_at)')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false }));
      return (rows || []).map(row => ({
        id: row.tracking_code,
        serverId: row.id,
        organizationId: row.organization_id,
        company: row.organizations?.name || '',
        recipient: row.recipient_name || '',
        email: row.recipient_email || '',
        description: row.description || '',
        mode: row.transport_mode,
        origin: row.origin,
        destination: row.destination,
        status: row.status,
        eta: row.estimated_delivery,
        events: (row.tracking_events || []).map(ev => ({
          id: ev.id, name: ev.event_name, location: ev.location,
          mode: ev.transport_mode, notes: ev.notes || '', date: ev.event_at
        })).sort((a,b) => new Date(a.date) - new Date(b.date))
      }));
    },
    async addEvent({ shipmentId, organizationId, name, location, transportMode, notes, eventAt, newStatus }) {
      return checked(supabase.rpc('append_shipment_event', {
        p_shipment_id: shipmentId,
        p_organization_id: organizationId,
        p_event_name: name,
        p_location: location,
        p_transport_mode: transportMode,
        p_notes: notes || null,
        p_event_at: eventAt || new Date().toISOString(),
        p_new_status: newStatus || null
      }));
    },
    async trackPublic(trackingCode) {
      const code = String(trackingCode || '').trim().toUpperCase();
      if (!/^CT-\d{4}-[A-Z0-9]{6}$/.test(code)) return null;
      const result = await checked(supabase.functions.invoke('public-track', { body: { tracking_code: code } }));
      return result || null;
    }
  };
}
