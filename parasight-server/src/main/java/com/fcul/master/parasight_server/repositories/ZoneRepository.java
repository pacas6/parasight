package com.fcul.master.parasight_server.repositories;

import com.fcul.master.parasight_server.models.Message;
import com.fcul.master.parasight_server.models.Zone;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ZoneRepository extends JpaRepository<Zone, UUID> {

}