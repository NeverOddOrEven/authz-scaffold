// Thin wrapper around @authzed/authzed-node.
//
// Uses the Promise-based client surface. `client.promises.<method>` mirrors
// the generated gRPC methods but:
//   - unary calls return Promise<Response>
//   - server-streaming calls return Promise<Response[]> (collected on close)
//
// Keeping the REST handlers in index.ts free of any SpiceDB / gRPC details.

import { v1 } from "@authzed/authzed-node";

const Permissionship = v1.CheckPermissionResponse_Permissionship;

export interface ObjectRef {
  type: string;
  id: string;
}

export interface SubjectRef extends ObjectRef {
  /** Optional sub-relation on the subject (e.g. `group:eng-team#member`). */
  relation?: string;
}

export interface CheckResult {
  allowed: boolean;
  permissionship: string;
}

// We ask for `fullyConsistent` throughout — strongest and easiest to reason
// about for a demo. Production apps usually thread a ZedToken and ask for
// `atLeastAsFresh` to trade a little staleness for a lot of throughput.
const FULLY_CONSISTENT: v1.Consistency = {
  requirement: { oneofKind: "fullyConsistent", fullyConsistent: true },
};

export class SpiceDbClient {
  private readonly client: v1.ZedClientInterface;

  constructor(endpoint: string, token: string, insecure: boolean) {
    const security = insecure
      ? v1.ClientSecurity.INSECURE_PLAINTEXT_CREDENTIALS
      : v1.ClientSecurity.SECURE;
    this.client = v1.NewClient(token, endpoint, security);
  }

  async check(args: {
    resource: ObjectRef;
    permission: string;
    subject: SubjectRef;
  }): Promise<CheckResult> {
    const response = await this.client.promises.checkPermission({
      resource: toObjectReference(args.resource),
      permission: args.permission,
      subject: toSubjectReference(args.subject),
      consistency: FULLY_CONSISTENT,
      withTracing: false,
      context: undefined,
    });
    const allowed = response.permissionship === Permissionship.HAS_PERMISSION;
    return {
      allowed,
      permissionship:
        Permissionship[response.permissionship] ?? String(response.permissionship),
    };
  }

  /**
   * LookupResources answers "which <resourceType> IDs does this subject have
   * <permission> on?" Great for rendering a filtered list view without
   * checking N resources one at a time.
   */
  async lookupResources(args: {
    resourceType: string;
    permission: string;
    subject: SubjectRef;
  }): Promise<string[]> {
    const responses = await this.client.promises.lookupResources({
      resourceObjectType: args.resourceType,
      permission: args.permission,
      subject: toSubjectReference(args.subject),
      consistency: FULLY_CONSISTENT,
      optionalLimit: 0,
      context: undefined,
      optionalCursor: undefined,
    });
    return responses.map((r) => r.resourceObjectId).filter(Boolean);
  }

  /**
   * LookupSubjects answers "which subjects of <subjectType> have <permission>
   * on <resource>?" Useful for admin UIs ("who can edit this doc?").
   */
  async lookupSubjects(args: {
    resource: ObjectRef;
    permission: string;
    subjectType: string;
  }): Promise<string[]> {
    const responses = await this.client.promises.lookupSubjects({
      resource: toObjectReference(args.resource),
      permission: args.permission,
      subjectObjectType: args.subjectType,
      optionalSubjectRelation: "",
      consistency: FULLY_CONSISTENT,
      context: undefined,
      optionalConcreteLimit: 0,
      optionalCursor: undefined,
      wildcardOption: v1.LookupSubjectsRequest_WildcardOption.EXCLUDE_WILDCARDS,
    });
    return responses
      .map((r) => r.subject?.subjectObjectId ?? r.subjectObjectId)
      .filter((s): s is string => !!s);
  }
}

function toObjectReference(ref: ObjectRef): v1.ObjectReference {
  return { objectType: ref.type, objectId: ref.id };
}

function toSubjectReference(ref: SubjectRef): v1.SubjectReference {
  return {
    object: { objectType: ref.type, objectId: ref.id },
    optionalRelation: ref.relation ?? "",
  };
}
