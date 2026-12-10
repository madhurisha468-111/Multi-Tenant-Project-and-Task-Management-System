package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.UserPreferencesEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserPreferencesRepository extends JpaRepository<UserPreferencesEntity, String> {
}
