package com.workspace.saas.domain.enums;

public enum Permission {
    WORKSPACE_VIEW("workspace:view"),
    WORKSPACE_MANAGE("workspace:manage"),
    MEMBER_VIEW("member:view"),
    MEMBER_INVITE("member:invite"),
    MEMBER_EDIT("member:edit"),
    MEMBER_REMOVE("member:remove"),
    MEMBER_MANAGE_ROLES("member:manage_roles"),
    PROJECT_VIEW("project:view"),
    PROJECT_CREATE("project:create"),
    PROJECT_UPDATE("project:update"),
    PROJECT_DELETE("project:delete"),
    TASK_VIEW("task:view"),
    TASK_CREATE("task:create"),
    TASK_UPDATE("task:update"),
    TASK_DELETE("task:delete"),
    TASK_ASSIGN("task:assign"),
    REPORT_VIEW("report:view"),
    REPORT_EXPORT("report:export"),
    AI_USE("ai:use"),
    BILLING_VIEW("billing:view"),
    BILLING_MANAGE("billing:manage"),
    SETTINGS_VIEW("settings:view"),
    SETTINGS_MANAGE("settings:manage");

    private final String code;

    Permission(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
