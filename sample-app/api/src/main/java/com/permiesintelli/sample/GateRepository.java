package com.permiesintelli.sample;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class GateRepository {
  private final JdbcClient jdbc;

  public GateRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<Gate> findAll() {
    return jdbc.sql("SELECT position, name, question FROM gates ORDER BY position")
        .query(Gate.class)
        .list();
  }

  public List<Gate> findByName(String text) {
    var contains = "lower(name) LIKE '%" + text.toLowerCase() + "%'";
    var sql = "SELECT position, name, question FROM gates WHERE " + contains + " ORDER BY position";
    return jdbc.sql(sql).query(Gate.class).list();
  }
}
