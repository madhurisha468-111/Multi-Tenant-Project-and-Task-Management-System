package com.workspace.saas.domain.util;

import java.util.Arrays;
import java.util.Locale;
import java.util.UUID;

public final class IdGenerator {

    private IdGenerator() {}

    public static String nextId(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
    }

    public static String computeInitials(String name) {
        if (name == null || name.isBlank()) {
            return "US";
        }
        String[] parts = Arrays.stream(name.trim().split("\\s+"))
                .filter(s -> !s.isBlank())
                .toArray(String[]::new);
        if (parts.length == 0) {
            return "US";
        }
        if (parts.length == 1) {
            String single = parts[0];
            return single.substring(0, Math.min(2, single.length())).toUpperCase(Locale.ROOT);
        }
        return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase(Locale.ROOT);
    }

    public static String slugify(String input) {
        if (input == null || input.isBlank()) {
            return "workspace";
        }
        String slug = input.toLowerCase(Locale.ROOT)
                .trim()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return slug.isEmpty() ? "workspace" : slug;
    }
}
