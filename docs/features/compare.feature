Feature: Compare up to three products
  As a shopper deciding between similar gadgets
  I want to see their details side by side
  So that I can choose without opening many tabs

  Scenario: The fourth product is refused
    Given I have added "HP Envy 13", "ThinkPad E14" and "MSI Modern 14" to compare
    When I look at the "Acer Aspire 5" product card
    Then its "Add to Compare" checkbox is disabled
    And the card says "Compare selected (3)"

  Scenario: A missing specification is shown honestly
    Given I am comparing a laptop with a "GPU" value and one without
    When I open the comparison page
    Then the GPU row shows "Not provided" for the second laptop

  Scenario: The shortlist survives a refresh
    Given I have added two products to compare
    When I reload the page
    Then the navbar still shows "Compare (2)"
