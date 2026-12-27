package com.permiesintelli.sample.summary;

/**
 * The person who looks, and the company they are looking at now. One person can work for several
 * companies. Whoever creates this has already checked that the person belongs to the company.
 */
public record Viewer(String personId, String companyId, boolean seesAmounts) {}
